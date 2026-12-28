// Whether someone is looking: the conversation views (web chat, TUI) report that they are open and
// which cards they drew. Cards never depend on it (a card waits for the user however long it takes);
// only questions that should not wait for nobody read it, such as the skill card asked at compaction.

// A view that stopped reporting is gone after this long.
const VIEW_LEASE_MS = 120_000;

function remember(map, key, value, limit) {
  map.delete(key);
  map.set(key, value);
  if (map.size > limit) map.delete(map.keys().next().value);
}

/** Shared with the TUI adapter, which reports its own views; set by createPresence. */
export const presenceBridge = {};

/** @param changed - called whenever a view reports. */
export function createPresence(changed = () => {}) {
  const views = new Map(), receipts = new Map();
  const id = (session, key) => JSON.stringify([session, key]);
  const presence = {
    viewing(session) {
      if (!session) return;
      remember(views, session, Date.now() + VIEW_LEASE_MS, 512);
      changed();
    },
    connected: session => views.get(session) > Date.now(),
    /** A view drew this card; true the first time. */
    received(session, key) {
      if (!session || typeof key !== 'string' || !key) return false;
      const tag = id(session, key);
      const fresh = !receipts.has(tag);
      remember(receipts, tag, true, 2048);
      remember(views, session, Date.now() + VIEW_LEASE_MS, 512);
      changed();
      return fresh;
    },
    delivered: (session, key) => receipts.has(id(session, key)),
  };
  Object.assign(presenceBridge, { received: presence.received, viewing: presence.viewing, connected: presence.connected });
  return presence;
}
