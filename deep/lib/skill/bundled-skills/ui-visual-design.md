# Interface visual design

For new pages, redesigns, "make it look nicer", color, type and spacing that do not fit together, and light and dark themes that disagree. Do not load this skill for pure logic, React 19 hook/async state bugs, or browser automation: use `deep-ptc-frontend-design` for interaction states (submitting, failed, stale requests, session switching) and `deep-ptc-local-web-testing` for browser verification.

## Read the existing design system first

- When the project has design variables, theme files, a component library or conventions in CLAUDE.md/AGENTS.md, follow all of them and only fill the gaps. Priority: the user's explicit request → the project's existing system → your own choice.
- For a DSH plugin interface, take colors, radii and shadows from the host's `--dsw-*` variables with fallback values, follow the host's light and dark mode, and do not start a separate set of theme colors. Read which variables the host actually uses with `cordis_inspect` or DevTools before using them. Under RC style scoping (`@scope ([data-plugin=...])`), avoid top-level `@import`/`@namespace` and mark portaled overlays with `data-plugin` when opted in.
- For a standalone project without a system, first write one sentence: who it is for, this page's single job, and the character you want. Then pick one detail that belongs only to this subject as part of the content (real units, the trade's terminology, the field's layout habits), not as decoration.

## Settle a small, complete set of variables

Write the decisions as variables at the top of the stylesheet; later rules only reference the variables.

- **4–6 colors**: page background, surface, three levels of text (body, secondary, muted), divider, one accent. Success, warning and error are semantic colors, defined separately and not counted as accents. Shifting the neutral grays slightly toward the accent's hue looks more intentional than pure gray.
- **Light and dark sets with the same variable names**: light in `:root`; dark only reassigns the same variables (following `prefers-color-scheme`, and overridden by `data-theme` when there is an explicit switch). Dark is not inverted: lower the brightness of large areas, replace shadows with thin borders, and tune the accent so it stays as clear on a dark background.
- **At most two typefaces**: one for body text, optionally one for headings or data. Write the full Chinese font stack (e.g. `"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui`); give numeric columns `font-variant-numeric: tabular-nums`.
- **A fixed type scale**: e.g. 12 / 13 / 14 / 16 / 20 / 24 / 32, body line height 1.6–1.75, headings 1.25–1.35. No size outside the scale on a page.
- **Spacing on a base of 4 or 8**: siblings use the `gap` of flex/grid, not margins on each element.

## Hierarchy and layout

- One focus per screen: one primary button (filled), the others outlined or text-styled. Secondary information gets a lighter color rather than shrinking until unreadable (body text no smaller than 12px).
- Repeated elements (cards, list rows, tags) share edges, baselines and padding, and the same kind of element sits in the same place. Content decides a container's height; choose the column count so the last row does not leave a single lonely cell.
- Borders, backgrounds, radii and shadows all say "this is a separate object": give them by role, and do not wrap every block in the same card.
- Numbering, eyebrows and dividers must carry real information (number things only when they really are in sequence).
- Long text is at most about 65 characters wide; tables, code and figures scroll horizontally inside their own containers, and the page itself never shows a horizontal scrollbar.

## Stable: the interface must not jump

- Give content that comes and goes (tasks, notifications, counts) a fixed place first: the section stays, and shows one line saying "None" when empty, instead of being inserted and removed.
- Things that end very quickly need not be shown (e.g. background commands that finish within 1.5 seconds); an entry that was shown stays in place for a few seconds after it ends, then leaves.
- Numbers that keep changing use tabular figures and a fixed minimum width, so ticking seconds do not push the text around.
- Asynchronous content reserves its height first (a skeleton or placeholder rows), so loading does not push the content below it.

## Motion and accessibility

- Use motion only for a meaningful moment (entering, completing, switching), 150–250ms, with an ease-out curve such as `cubic-bezier(.22,1,.36,1)`; turn it off under `prefers-reduced-motion`.
- Body text contrast at least 4.5:1, icons and large text 3:1; color is never the only carrier of information (charts label values directly, states have text).
- Every clickable element has a visible `:focus-visible`, and touch targets are at least 32px.

## Avoid the template look

When the user has not named a style, do not fall into these common patterns: off-white background with serif headings and terracotta; near-black background with a single neon green; a purple-blue gradient hero; emoji as subheadings; everything centered; every block with the same large radius and large shadow. When the user asks for one of these styles by name, do it.

## Self-check before delivering

1. At 375px and 1280px wide: the main action is reachable, there is no horizontal scroll, no text is cut off.
2. Look at light and dark once each: no color is readable in only one theme, and `body` has an explicit background color.
3. Look once each at the longest real text, the empty state, loading and an error.
4. Tab through with the keyboard once: the focus order makes sense and is visible.
5. Write down what you saw before changing anything; do not guess.

### Runnable example

Open the [variables and components example](examples/visual-tokens.html) in a browser: a complete set of light and dark variables, a type scale, button hierarchy and a stable status row. Switch between light, dark and follow-system at the top right and confirm every component is readable in both themes. When reusing it, replace the variables' values first and leave the component rules alone.
