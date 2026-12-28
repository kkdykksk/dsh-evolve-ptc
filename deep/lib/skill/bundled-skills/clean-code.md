# Readable code and systematic fixes

Use this when the design of a change matters, especially for recurring faults, unclear state ownership, tangled control flow or logic copied between several callers. Fit the existing language, repository conventions and public contracts. A small local defect can have a small local fix.

## Understand the rule before changing its implementation

- State the observable behavior in one sentence. Give a concrete input, the expected result and what must remain unchanged. For an existing bug, reproduce it with the shortest sequence that still fails.
- Trace one operation from input through validation, state change and side effects to what the user sees. Find the first place the actual state diverges. Check other entry points, including background work, replay and old clients when relevant.
- Identify the owner of each fact. Separate stored facts, derived values and presentation. When two places disagree, find which one should decide and which should merely display the result.
- Compare the smallest local correction with a change to the shared rule. Prefer the solution that makes the next ordinary change straightforward, preserves unrelated behavior and removes the cause for every affected caller. Explain any real trade-off in the review.

## Make the design easy to read

- Let the entry point describe the operation in domain language. Name functions by what they do, values by what they mean, and quantities by their units. A reader should be able to predict the result and spot writes or external calls without opening every helper.
- Keep each decision in one place. When several callers implement the same rule, move it to the layer that owns the relevant state. Keep policy independent of transport, rendering and storage where that separation makes testing or reuse simpler.
- Model mutually exclusive states explicitly. Keep independent dimensions separate. For example, a confirmed task can be paused, and a completed task can still have an external job winding down. Derive button visibility from the same decision the server enforces.
- Validate unfamiliar data at the boundary. Pass a well-defined value inward. Retain checks that protect permissions, concurrent writes or data integrity. Remove repeated checks only when the earlier guarantee actually covers every caller.
- Prefer a clear normal path, early exits for invalid cases and explicit failure outcomes. Handle errors where recovery is possible. Preserve the cause and enough context to diagnose the failure. Keep cleanup beside resource ownership, including cancellation and partial initialization.
- Extract a helper when it names a useful idea or isolates a reason to change. Similar-looking code with different business rules can remain separate. Avoid speculative layers, flag-heavy interfaces and clever expressions that hide ordering or ownership.
- Make the diff easy to audit. Use the existing formatter and idioms, preserve unrelated work, remove the superseded path and document only non-obvious constraints, decisions and compatibility requirements.

## Worked example — an old reply changes a newly issued question

Issue A at revision 1, receive a chat interruption, issue A at revision 2, then receive a delayed click from revision 1. The title is identical. A historical “unanswered” label describes a past event and cannot decide whether work waits now.

Give the session one authoritative transition. Use the session, card id and revision to address an issuance. The following is pseudocode for a store with an atomic conditional update.

```text
submit(key, answer):
    current = store.current(key.session, key.card)
    if current is absent or current.revision != key.revision: return stale
    if current.phase != open: return alreadyHandled
    decision = validate(answer, current.options)
    return store.commitIfCurrent(key, expectedPhase=open, decision)
```

The last operation checks again at commit because two callers can read the same open revision. If delivery can be retried, associate the receipt with the accepted revision so a retry cannot repeat the effect. The UI, notifications and waiting count should all read the same current decision. Keep revision 1 visible in history. Remove any second handler that closes “whatever is current” later.

## Review the result

1. Run the original failure case and its closest successful neighbor. Assert the resulting state, emitted effects and what must **not** happen. For the example, a stale click changes nothing, a current click produces one receipt, and the waiting count drops to zero even after replay.
2. Exercise the real integration boundary if a simplified test bypasses the cause. Use a concurrent submission, restart, malformed input or failed write when it actually tests the risk.
3. Read the final diff as a maintainer. Where would the next rule change go? Can a caller bypass it? Are any stale branches, hidden writes, misleading names or unnecessary dependencies left?
4. Report the trigger, cause, design choice and observed verification. Distinguish executed tests from reasoning, and disclose remaining gaps. Avoid claiming a performance improvement without comparable measurements.
