// dsh-deep-ptc-tui — the terminal parallel of dsh-deep-ptc-mode.
//
// Same kernel, different surface: the core row (dsh-deep-ptc-mode with surface: tui) provides the
// tools, projections, commands and the task/project/card state; this plugin draws that state in
// dsh-TUI with four side panels, managed dialogs, a full-screen adjustment card and a status line.
//
// The terminal seams (tuiPanels, tuiDialogs, tuiScenes, tuiStatus, tuiToast) mount after the kernel
// rows, so every registration waits for them with ctx.inject instead of probing once at apply time.

import z from '@deepseek-ai/schemastery';
import { createRuntime } from './runtime.js';
import { createPanels } from './panels.js';
import { createDialogs } from './dialogs.js';
import { createChangeScene } from './scene-change.js';
import { installStatus } from './status.js';
import { installCommands } from './commands.js';

export const name = 'deep-ptc-tui';

export const Config = z.object({
  // Per-panel switches; every key defaults to on.
  panels: z.any().default({}),
  dialogs: z.boolean().default(true),
  scene: z.boolean().default(true),
  status: z.boolean().default(true),
  commands: z.boolean().default(true),
});

const UI_SERVICES = ['tuiPanels', 'tuiDialogs', 'tuiScenes', 'tuiStatus', 'tuiToast'];

/**
 * Wire the terminal surface.
 * @param ctx - Cordis context of the TUI host.
 * @param config - validated plugin config (schema defaults applied).
 */
export function apply(ctx, config = {}) {
  const resolved = {
    panels: config.panels ?? {},
    dialogs: config.dialogs !== false,
    scene: config.scene !== false,
    status: config.status !== false,
    commands: config.commands !== false,
  };
  const runtime = createRuntime(ctx);
  const disposers = [];
  // The command service may arrive after apply, independently of the panel services.
  if (resolved.commands) ctx.inject(['commands'], child => child.effect(() => installCommands(child, resolved, runtime)));
  runtime.schedule();

  ctx.inject(UI_SERVICES, child => {
    runtime.setUiContext(child);
    const dialogs = createDialogs(child, resolved, runtime);
    runtime.bindDialogs({
      pump: () => { void dialogs.pump(); },
      change: dialogs.change,
      project: dialogs.proposal,
      card: dialogs.card,
      dismissChange: dialogs.dismissChange,
    });
    disposers.push(() => dialogs.dispose());
    if (resolved.panels) disposers.push(createPanels(child, resolved, runtime));
    const scene = resolved.scene ? createChangeScene(child, resolved, runtime) : { dispose() {} };
    disposers.push(() => scene.dispose());
    if (resolved.status) {
      const disposeStatus = installStatus(child, resolved, runtime);
      disposers.push(disposeStatus);
    }
    runtime.schedule();
  });

  ctx.effect(() => () => {
    for (const dispose of disposers.reverse()) {
      try { dispose(); } catch { /* one registration's teardown */ }
    }
    runtime.dispose();
  }, 'Deep PTC TUI: terminal surface');
}
