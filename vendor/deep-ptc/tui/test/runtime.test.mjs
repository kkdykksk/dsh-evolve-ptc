import assert from 'node:assert/strict';
import test from 'node:test';
import { createRuntime } from '../lib/runtime.js';

const fakeContext = () => ({
  get: () => undefined,
  on: () => {},
  effect: () => {},
});

test('the runtime snapshot is referentially stable between refreshes', () => {
  const runtime = createRuntime(fakeContext());
  try {
    const first = runtime.snapshot();
    assert.equal(runtime.snapshot(), first, 'useSyncExternalStore requires the same object');
    assert.equal(first.sessionId, '');
    runtime.setActive('session-1');
    const activated = runtime.snapshot();
    assert.equal(runtime.snapshot(), activated);
    assert.equal(activated.sessionId, 'session-1');
    assert.equal(activated.view, undefined);
    runtime.refresh();
    const refreshed = runtime.snapshot();
    assert.equal(runtime.snapshot(), refreshed);
    assert.notEqual(refreshed, activated);
    assert.equal(refreshed.view.sessionId, 'session-1');
  } finally {
    runtime.dispose();
  }
});

test('the runtime reports receipts and toasts without host services', () => {
  const runtime = createRuntime(fakeContext());
  try {
    assert.equal(runtime.receipt('card:q1:1'), false);
    assert.equal(runtime.toast('hello'), false);
    assert.equal(runtime.openScene('deep-ptc-change'), false);
    runtime.setActive('s');
    runtime.refresh();
    assert.equal(runtime.view.sessionId, 's');
  } finally {
    runtime.dispose();
  }
});
