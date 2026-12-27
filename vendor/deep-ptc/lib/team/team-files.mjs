// Local files that let an independent client find this host again after a restart.
//
//   $DSH_HOME/storages/deep-ptc-group/teams.json     teamId -> sessionId (no secrets)
//   $DSH_HOME/storages/deep-ptc-group/endpoint.json  current loopback bridge URL and pid (no secrets)
//   $DSH_HOME/storages/deep-ptc-group/pairings/<teamId>-<member>.json
//        written once at pairing for the user to hand to a client: the token plus where the endpoint
//        file is. The session log keeps only the token's SHA-256.
//
// Nothing here is written into a repository or a member's worktree.

import { readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { atomicWrite } from '../core/files.mjs';

export const groupStorage = (env = process.env) => join(typeof env.DSH_HOME === 'string' && env.DSH_HOME ? env.DSH_HOME : join(homedir(), '.dsh'), 'storages', 'deep-ptc-group');

function readJson(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return undefined; }
}

export function createTeamFiles({ dir = groupStorage() } = {}) {
  const indexPath = join(dir, 'teams.json');
  const endpointPath = join(dir, 'endpoint.json');
  return {
    dir,
    endpointPath,
    teams() {
      const doc = readJson(indexPath);
      return doc && typeof doc.teams === 'object' && doc.teams ? doc.teams : {};
    },
    remember(teamId, sessionId) {
      const teams = this.teams();
      if (teams[teamId] === sessionId) return;
      atomicWrite(indexPath, JSON.stringify({ v: 1, teams: { ...teams, [teamId]: sessionId } }, null, 2));
    },
    publishEndpoint(url) {
      atomicWrite(endpointPath, JSON.stringify({ v: 1, url, pid: process.pid, at: Date.now() }, null, 2));
    },
    withdrawEndpoint(url) {
      const current = readJson(endpointPath);
      if (current?.url === url && current?.pid === process.pid) rmSync(endpointPath, { force: true });
    },
    writePairing({ teamId, member, label, token }) {
      const file = join(dir, 'pairings', `${teamId}-${member}.json`);
      atomicWrite(file, JSON.stringify({ v: 1, kind: 'deep-group-pairing', teamId, member, label, token, endpoint: endpointPath }, null, 2));
      return file;
    },
    dropPairing(teamId, member) {
      rmSync(join(dir, 'pairings', `${teamId}-${member}.json`), { force: true });
    },
  };
}

/** Client side: read a pairing file and the endpoint it points to. */
export function readPairing(file) {
  const pairing = readJson(file);
  if (pairing?.kind !== 'deep-group-pairing' || typeof pairing.token !== 'string') throw new Error(`Not a Deep Group pairing file: ${file}`);
  const endpoint = readJson(pairing.endpoint);
  return { ...pairing, url: typeof endpoint?.url === 'string' ? endpoint.url : '' };
}
