# Verifying a local web interaction

For verifying one specific behavior in a real browser, for example that clicking a button once or twice rapidly updates the visible state and sends exactly one request. First look for the repository's existing browser test entry point and a usable Playwright environment.

1. Pin down one user action and one observable result (visible UI update, network request count, or session-switch isolation). Reuse an existing test address when there is one; when you start the service yourself, record this task's background job ID and the address.
2. Open the page and wait until the target control is visible and enabled. A DSH or desktop plugin page keeps long-lived SSE/WebSocket connections, so never wait on `networkidle`; wait for a specific control or state instead. Select elements by role, visible name or test ID on the current page.
3. Perform real clicks or keyboard actions and assert both the visible result and the request count. For duplicate-submission or race-condition checks, double-click or switch sessions mid-flight and confirm no duplicate request fires and no stale response overwrites the active view. Record relevant console errors, failed requests or one screenshot that shows the problem.
4. Close the pages and temporary services you created. When delivering, explicitly separate paths verified in a real browser (and React 19 RC host) from paths covered only by offline React 18 component tests.

Written for DSH on its own. Workflow reference: [Anthropic's webapp-testing](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md).
