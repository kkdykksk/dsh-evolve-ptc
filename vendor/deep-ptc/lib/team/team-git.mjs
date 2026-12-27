// Read-only Git facts for team deliveries.
//
// Every command runs as `git -C <dir> ...` through execFile (no shell), with GIT_OPTIONAL_LOCKS=0 so
// `status` never rewrites an index, no prompts, a timeout and an output cap. The only command that
// creates objects (merge-tree --write-tree) writes them into a throw-away object directory; the
// repository is reached through alternates, so its object store, refs, index and worktrees are not
// touched. Only repositories the user authorized (repo.add) are inspected; a path that resolves to
// any other repository is refused, never "fallen back" to.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, resolve } from 'node:path';

const FULL_SHA = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/u;
const MAX_FILES = 400;

/** @param options - `{ gitPath = 'git', timeoutMs = 20000, run? }` (`run` replaces execFile in tests). */
export function createTeamGit({ gitPath = 'git', timeoutMs = 20_000, run } = {}) {
  const exec = run ?? ((args, { cwd, env } = {}) => new Promise(resolvePromise => {
    execFile(gitPath, args, {
      cwd,
      env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: '', LC_ALL: 'C', ...env },
      timeout: timeoutMs,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true,
      encoding: 'utf8',
    }, (error, stdout, stderr) => resolvePromise({
      code: error ? (typeof error.code === 'number' ? error.code : -1) : 0,
      stdout: String(stdout ?? ''),
      stderr: String(stderr ?? error?.message ?? ''),
      missing: error?.code === 'ENOENT',
    }));
  }));
  const git = (dir, args, env) => exec(['-C', dir, '-c', 'core.quotepath=off', ...args], { cwd: dir, env });
  const line = result => result.stdout.split(/\r?\n/u)[0].trim();

  async function repository(path) {
    if (typeof path !== 'string' || !isAbsolute(path)) return { error: 'An absolute local path is required.' };
    const top = await git(path, ['rev-parse', '--show-toplevel']);
    if (top.missing) return { error: 'Git is not available on this host; progress sharing still works without it.' };
    if (top.code !== 0) return { error: `Not a Git work tree: ${top.stderr.trim().split('\n')[0] || 'unknown'}` };
    const common = await git(path, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
    if (common.code !== 0) return { error: 'Cannot resolve the repository’s Git directory.' };
    const commonDir = await canonical(line(common));
    const roots = await git(path, ['rev-list', '--max-parents=0', 'HEAD']);
    const head = await git(path, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    // The repository is identified by its shared Git directory (all worktrees of one clone agree),
    // never by a folder or branch name. Root commits relate clones on other machines.
    return {
      id: `rp-${createHash('sha256').update(commonDir).digest('hex').slice(0, 12)}`,
      label: basename(resolve(line(top))),
      path: resolve(line(top)),
      commonDir,
      roots: roots.code === 0 ? roots.stdout.split(/\s+/u).filter(Boolean).slice(0, 4) : [],
      defaultBranch: head.code === 0 ? line(head) : '',
    };
  }

  /** The authorized repository a local path belongs to, or a reason. */
  async function repoOf(state, path) {
    const facts = await repository(path);
    if (facts.error) return facts;
    const repo = Object.values(state.repos ?? {}).find(r => r.commonDir === facts.commonDir);
    if (!repo) return { error: `That directory belongs to a repository the user has not authorized for this team (${facts.label}).` };
    return { repo, facts };
  }

  async function worktree(state, path) {
    const found = await repoOf(state, path);
    if (found.error) return found;
    const top = found.facts.path;
    const [branch, head, dirty] = await Promise.all([
      git(top, ['symbolic-ref', '--quiet', '--short', 'HEAD']),
      git(top, ['rev-parse', 'HEAD']),
      git(top, ['status', '--porcelain', '--untracked-files=normal']),
    ]);
    return {
      repoId: found.repo.id,
      path: top,
      label: basename(top),
      branch: branch.code === 0 ? line(branch) : '',
      head: head.code === 0 ? line(head) : '',
      dirtyCount: dirty.code === 0 ? dirty.stdout.split('\n').filter(Boolean).length : -1,
    };
  }

  function repoFor(state, repoId) {
    const repos = Object.values(state.repos ?? {});
    if (repoId) return state.repos?.[repoId];
    return repos.length === 1 ? repos[0] : undefined;
  }

  async function resolveCommit(dir, ref) {
    if (typeof ref !== 'string' || !ref.trim() || ref.startsWith('-')) return { error: 'A commit or branch name is required.' };
    const res = await git(dir, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref.trim()}^{commit}`]);
    return res.code === 0 ? { sha: line(res) } : { error: `Cannot resolve ${ref} to a commit here.` };
  }

  /**
   * Freeze a delivery: full commit, base, branch, changed files, and what was left out.
   * `input`: `{ worktree?, commit?, base?, branch?, repoId? }`. Without a worktree the commit must be a full id;
   * if this host does not have the object, the delivery is recorded as `objects: 'missing'`.
   */
  async function inspectDelivery(state, actor, input = {}) {
    const lease = state.leases?.[actor.id];
    const path = typeof input.worktree === 'string' && input.worktree ? input.worktree : lease?.path;
    let repo, dir, branch = typeof input.branch === 'string' ? input.branch.slice(0, 200) : '', dirtyCount = -1, label = '';
    if (path) {
      const found = await worktree(state, path);
      if (found.error) return found;
      repo = state.repos[found.repoId];
      dir = found.path;
      branch ||= found.branch;
      dirtyCount = found.dirtyCount;
      label = found.label;
    } else {
      repo = repoFor(state, input.repoId);
      if (!repo) return { error: 'Name the worktree, or the repository when the team has several.' };
      dir = repo.path;
    }
    const wanted = typeof input.commit === 'string' && input.commit ? input.commit : path ? 'HEAD' : '';
    if (!wanted) return { error: 'A delivery without a local worktree needs the full commit id.' };
    const commit = await resolveCommit(dir, wanted);
    if (commit.error) {
      if (FULL_SHA.test(wanted)) {
        return { repoId: repo.id, branch, commit: wanted, base: FULL_SHA.test(input.base ?? '') ? input.base : '', files: [], dirtyCount, objects: 'missing',
          notes: ['This host has no object for that commit. Fetch it with the owner’s authorization, or hand over a bundle (git bundle create).'] };
      }
      return commit;
    }
    const notes = [];
    let base = '';
    if (input.base) {
      const b = await resolveCommit(dir, input.base);
      if (b.error) return { error: `Base: ${b.error}` };
      base = b.sha;
    } else if (repo.defaultBranch) {
      const mb = await git(dir, ['merge-base', commit.sha, repo.defaultBranch]);
      if (mb.code === 0) { base = line(mb); notes.push(`Base taken as merge-base with ${repo.defaultBranch}.`); }
    }
    let baseOk = Boolean(base);
    if (base) baseOk = (await git(dir, ['merge-base', '--is-ancestor', base, commit.sha])).code === 0;
    if (base && !baseOk) notes.push('The base is not an ancestor of the delivered commit.');
    const files = base && baseOk ? await changedFiles(dir, base, commit.sha) : [];
    if (dirtyCount > 0) notes.push(`${dirtyCount} uncommitted change(s) in the worktree are NOT part of this delivery.`);
    return { repoId: repo.id, branch, base, commit: commit.sha, baseOk, files, dirtyCount, objects: 'present', notes, ...(label ? { worktree: label } : {}) };
  }

  async function changedFiles(dir, from, to) {
    const [names, nums] = await Promise.all([
      git(dir, ['diff', '--no-color', '--name-status', '-M', from, to]),
      git(dir, ['diff', '--no-color', '--numstat', '-M', from, to]),
    ]);
    if (names.code !== 0) return [];
    const binary = new Set(nums.stdout.split('\n').filter(l => l.startsWith('-\t-\t')).map(l => l.split('\t').at(-1)));
    return names.stdout.split('\n').filter(Boolean).slice(0, MAX_FILES).map(row => {
      const [status, a, b] = row.split('\t');
      const path = b ?? a;
      return { status: status[0], path, ...(b ? { from: a } : {}), ...(binary.has(path) || [...binary].some(x => x.endsWith(path)) ? { binary: true } : {}) };
    });
  }

  function deliveryOf(item, deliveryId) {
    const list = item?.deliveries ?? [];
    return deliveryId ? list.find(d => d.id === deliveryId) : list.at(-1);
  }

  /** Is the delivered commit in `target`? Ancestry proves it; equivalent patches only suggest it. */
  async function mergeStatus(state, item, { target, deliveryId } = {}) {
    const delivery = deliveryOf(item, deliveryId);
    if (!delivery?.git) return { error: 'This work item has no Git delivery to check.' };
    const repo = state.repos?.[delivery.git.repoId];
    if (!repo) return { error: 'The delivery’s repository is no longer authorized.' };
    const t = await resolveCommit(repo.path, target);
    if (t.error) return { target: String(target ?? ''), deliveryId: delivery.id, commit: delivery.git.commit, state: 'error', detail: t.error };
    const facts = { target: String(target), targetCommit: t.sha, deliveryId: delivery.id, commit: delivery.git.commit };
    const has = await git(repo.path, ['cat-file', '-e', `${delivery.git.commit}^{commit}`]);
    if (has.code !== 0) return { ...facts, state: 'error', detail: 'The delivered commit is not in this repository’s object store.' };
    const anc = await git(repo.path, ['merge-base', '--is-ancestor', delivery.git.commit, t.sha]);
    if (anc.code === 0) return { ...facts, state: 'merged', method: 'ancestor' };
    if (anc.code !== 1) return { ...facts, state: 'error', detail: anc.stderr.trim().slice(0, 200) || 'git merge-base failed' };
    const cherry = await git(repo.path, ['cherry', t.sha, delivery.git.commit, ...(delivery.git.base ? [delivery.git.base] : [])]);
    const marks = cherry.stdout.split('\n').filter(Boolean);
    if (cherry.code === 0 && marks.length && marks.every(m => m.startsWith('-'))) {
      return { ...facts, state: 'equivalent', method: 'patch-id', detail: 'Every delivered patch has an equivalent in the target (cherry-pick or rebase). Squash merges are not detected. Needs confirmation.' };
    }
    return { ...facts, state: 'not_merged', method: 'ancestor', detail: cherry.code === 0 ? `${marks.filter(m => m.startsWith('+')).length} delivered commit(s) have no equivalent in the target.` : '' };
  }

  /**
   * Trial-merge the delivery into `target` without touching the repository: the result tree goes to
   * a temporary object directory. Separates path overlap (a risk) from real conflicts (merge-tree).
   */
  async function trialMerge(state, item, { target, deliveryId } = {}) {
    const delivery = deliveryOf(item, deliveryId);
    if (!delivery?.git) return { error: 'This work item has no Git delivery to merge.' };
    const repo = state.repos?.[delivery.git.repoId];
    if (!repo) return { error: 'The delivery’s repository is no longer authorized.' };
    const t = await resolveCommit(repo.path, target);
    const facts = { target: String(target ?? ''), deliveryId: delivery.id, commit: delivery.git.commit };
    if (t.error) return { ...facts, outcome: 'error', detail: t.error, conflicts: [], overlap: [] };
    facts.targetCommit = t.sha;
    const mb = await git(repo.path, ['merge-base', t.sha, delivery.git.commit]);
    const base = mb.code === 0 ? line(mb) : '';
    const drift = delivery.git.base ? await git(repo.path, ['rev-list', '--count', `${delivery.git.base}..${t.sha}`]) : undefined;
    const [ours, theirs] = base ? await Promise.all([changedFiles(repo.path, base, t.sha), changedFiles(repo.path, base, delivery.git.commit)]) : [[], []];
    const touched = new Set(ours.flatMap(f => [f.path, f.from].filter(Boolean)));
    const overlap = theirs.flatMap(f => [f.path, f.from].filter(Boolean)).filter(p => touched.has(p));
    const objects = await git(repo.path, ['rev-parse', '--path-format=absolute', '--git-path', 'objects']);
    if (objects.code !== 0) return { ...facts, outcome: 'error', detail: 'Cannot locate the object store.', conflicts: [], overlap };
    const scratch = await mkdtemp(join(tmpdir(), 'deep-group-trial-'));
    try {
      const run = await git(repo.path, ['merge-tree', '--write-tree', '--name-only', '--no-messages', t.sha, delivery.git.commit], {
        GIT_OBJECT_DIRECTORY: scratch,
        GIT_ALTERNATE_OBJECT_DIRECTORIES: line(objects),
      });
      const rows = run.stdout.split('\n').map(s => s.trim()).filter(Boolean);
      const common = {
        ...facts,
        base,
        drift: drift?.code === 0 ? Number(line(drift)) : undefined,
        overlap: [...new Set(overlap)],
        binary: theirs.filter(f => f.binary).map(f => f.path),
        renames: theirs.filter(f => f.status === 'R').map(f => `${f.from} → ${f.path}`),
        deletes: theirs.filter(f => f.status === 'D').map(f => f.path),
      };
      if (run.code === 0) return { ...common, outcome: 'clean', tree: rows[0] ?? '', conflicts: [] };
      if (run.code === 1) return { ...common, outcome: 'conflicts', tree: rows[0] ?? '', conflicts: rows.slice(1) };
      // A failed command is not "no conflict".
      return { ...common, outcome: 'error', detail: run.stderr.trim().slice(0, 300) || `git merge-tree exited ${run.code}`, conflicts: [] };
    } finally {
      await rm(scratch, { recursive: true, force: true }).catch(() => {});
    }
  }

  return { repository, worktree, inspectDelivery, mergeStatus, trialMerge };
}

async function canonical(path) {
  const real = await realpath(path).catch(() => resolve(path));
  const clean = resolve(real).replace(/[\\/]+$/u, '');
  return process.platform === 'win32' ? clean.toLowerCase().replaceAll('\\', '/') : clean;
}
