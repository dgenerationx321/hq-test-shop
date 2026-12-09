# Accessibility, performance and design audit (M3-T02)

Audited 2026-12-09 against the Vite dev server on `main` (after M2-T01..T03). Method: scripted
Playwright/Chromium 1280x800 runs reading computed styles and driving the real UI, once per theme
(forced with the in-app theme toggle and `prefers-color-scheme`). Contrast ratios are computed from
the rendered colours (WCAG relative luminance), not copied from the token comments.

Limits: no real screen reader (NVDA/VoiceOver) was run, so names/roles/live regions are checked from
the DOM and accessibility attributes only. Performance is from headless Chromium on a developer
machine, plus a 4x CPU-throttle run as a proxy for a slower device.

## Result

| Area | Verdict |
|---|---|
| Open serious/critical accessibility issues | **None** |
| Latency at 10,000 tasks (target < 100 ms) | **Pass** (worst p95 37 ms at 4x throttle) |
| Design rules | **All pass** |
| Fixed during audit | 2 (placeholder contrast, checkbox target size) |
| Open, for the lead | 3 low / advisory items (see end) |

## WCAG 2.2 AA

| Criterion | Light | Dark | Notes |
|---|---|---|---|
| 1.4.3 Text contrast (4.5:1) | Pass | Pass | Lowest after fix: done-task title 5.26 / 5.85; muted text 6.14 / 7.16. Task title 16.44 / 13.99, heading 15.49 / 14.97, error text 6.73 / 7.52, toast 15.49 / 14.97, Add button 7.50 / 9.21. |
| 1.4.3 Placeholder text | **Fixed** (was 4.3) | **Fixed** (was 3.7) | Browser default `#757575` failed on both surfaces. `::placeholder` now uses `--color-muted` (6.5 / 6.7). `src/styles/base.css`. |
| 1.4.11 Non-text contrast (3:1) | Pass | Pass | Input border 6.73 / 7.52 against page; control borders use `--color-border-strong`; focus ring (accent) 7.06 / 8.97 against bg. |
| 2.4.7 / 2.4.13 Focus visible | Pass | Pass | Every stop in a 16-press Tab walk had a visible 2px outline. Toast Undo uses an inverted ring so it stays visible on the dark toast. |
| 2.1.1 Keyboard | Pass | Pass | Add (Enter), edit (Enter/type/Enter), toggle (Space), delete (Enter), undo (Enter), Escape-cancel all work without a pointer. |
| 2.4.3 Focus order | Pass | Pass | Theme, Add, filter (single radio tab stop), then rows top to bottom (checkbox, Edit, Delete), then the dev seed button. Matches visual order. |
| 2.4.3 Focus after edit | Pass | n/a | Focus returns to the row's Edit button after Enter and after Escape. Escape restores the original title. |
| 4.1.2 Name, role, value | Pass | Pass | 0 unlabelled inputs/buttons. Row checkbox labelled by the task title; Edit/Delete include the title in the name; filter and theme are labelled radio groups in a `fieldset`/`legend`. |
| 4.1.3 Status messages | Pass | Pass | Toast is a permanent `role=status` live region; remaining count is `aria-live=polite`; add-form error is `role=alert`. |
| aria-setsize / aria-posinset | Pass | Pass | At 10,000 tasks only 12 rows are in the DOM; first row reports 1 of 10000, last rendered row 12 of 10000. List is `ul[aria-label=Tasks]`. |
| 1.4.4 Resize text / 1.4.10 Reflow | Pass | Pass | 200% (640 CSS px) and 400% (320 CSS px): `scrollWidth == clientWidth`, no horizontal scroll. Viewport meta allows zoom. |
| 2.3.3 / reduced motion | Pass | Pass | With `prefers-reduced-motion: reduce`, toast animation and button transitions compute to 0.01 ms. |
| 2.2.1 Timing adjustable | Pass | Pass | Toast countdown pauses on hover and focus (by code review of `Toast.tsx`). |
| 2.5.8 Target size (24px) | **Fixed** | **Fixed** | Row checkboxes were 20x20; now 24x24 (`src/components/TaskRow.css`). Edit/Delete/Add/Undo are at least 32px tall. |
| 3.1.1 / 2.4.2 / 1.3.1 Page basics | Pass | Pass | `lang=en`, title "Tasks", one `h1`, semantic `main`/`header`/`form`/`ul`. |

## Interaction latency at 10,000 tasks

Method: each action is triggered in the page and timed until after the next animation frame plus a
task turn (so it includes React commit and paint), 15 samples each (5 for filter).

| Action | 1x CPU median / p95 | 4x CPU throttle median / p95 |
|---|---|---|
| Add task | 16.5 / 18.4 ms | 23.7 / 37.3 ms |
| Edit and save | 16.5 / 17.9 ms | 14.0 / 18.1 ms |
| Toggle done | 16.5 / 18.4 ms | 16.8 / 18.7 ms |
| Change filter | 16.7 / 18.3 ms | 18.6 / 21.3 ms |

Everything is within one to two frames; worst case 37 ms, well under the 100 ms target.

Scroll smoothness: a 3-second programmatic scroll through the first ~20% of the list rendered 26 rows
at any time. At 1x there were 0 frames over 34 ms (average 16.7 ms, p95 16.7 ms). At 4x throttle, 2 of
158 frames were over 34 ms and none over 50 ms (p95 33.4 ms). No jank found.

## Design rules (computed over every element in both states, toast showing)

| Rule | Result |
|---|---|
| No gradients | Pass (0 elements with a gradient background) |
| No emoji icons | Pass (0 text nodes containing pictographic characters) |
| No glassmorphism / backdrop blur | Pass (0 elements with `backdrop-filter`) |
| No card-in-card | Pass (0 bordered/filled rounded boxes nested in another) |
| No decorative shadows | Pass (the only `box-shadow` is the toast Undo focus ring) |

## Fixes made

1. `src/styles/base.css`: `::placeholder` set to `--color-muted`, opacity 1 (1.4.3).
2. `src/components/TaskRow.css`: checkbox 20px to 24px (2.5.8). Row height is set by the 32px buttons,
   so list layout and the virtualizer's row estimate are unaffected.

## Open items for the lead (none serious or critical)

- **Low, unverified with real AT:** run NVDA/VoiceOver once over the toast and the virtualized list
  before release; the DOM semantics are correct but announcement behaviour was not heard.
- **Low:** the fixed-position toast can overlap the bottom of the page for 5 s (or longer while
  hovered/focused). I did not find a case where it hides a focused control, but 2.4.11 (focus not
  obscured) was not exhaustively tested at 400% zoom.
- **Advisory:** `TaskList` `ESTIMATED_ROW_HEIGHT` is 53 px while rendered rows measure about 57 px;
  the virtualizer measures rows so this is harmless, but updating it avoids a small first-scroll
  correction. (Outside this task's files.)
