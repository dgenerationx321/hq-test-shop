# Spec — hq-test-shop (To-do list app)

Input: PRD only — `.hq-input/01-first-prd.md` (one short Hinglish paragraph, read fully)
Domain and stack: client-side web app; React + TypeScript, Vite, list virtualization (@tanstack/react-virtual), Vitest + Testing Library, Playwright (smoke). No backend.

## Goals and users
- Goal: a simple, complete to-do list app in React used as an HQ test project. It must feel modern and deliberately designed, not generic "AI slop".
- User: a single person managing personal tasks in the browser.

## Scope (v1) / Out of scope
In scope: add, edit, complete/uncomplete, delete tasks ("sab kuch hona chahiye" read as full CRUD); a virtualized list that stays smooth with thousands of items; filter (all/active/done); persistence in localStorage; keyboard and screen-reader support; light and dark theme.
Out of scope: accounts, backend/sync, multi-user, due dates, tags, drag-reorder, notifications, i18n.

## Requirements (functional, each testable)
- F1 Add: typing a title and pressing Enter or Add creates a task at the top; empty or whitespace-only titles are rejected; the input refocuses.
- F2 Edit: a task title can be edited inline (Enter/blur saves, Esc cancels); empty edit is rejected and keeps the old title.
- F3 Complete: a checkbox toggles done; done tasks get a distinct but readable style.
- F4 Delete: a task can be removed, with an undo available for a few seconds.
- F5 Virtualized list: only visible rows are in the DOM (assert row count in DOM is far below total with 10,000 tasks); scrolling stays smooth; edit and focus survive scrolling.
- F6 Filter and count: all/active/done filter and an "N left" counter.
- F7 Persistence: tasks survive reload (localStorage, versioned schema, safe fallback on corrupt data).
- F8 Seed tool: a dev-only way to load 10,000 sample tasks to prove virtualization.

## Non-functional
- Performance: 10,000 tasks, add/edit/toggle under 100 ms interaction latency, 60 fps scroll on a mid laptop; memoized rows.
- Accessibility: WCAG 2.2 AA; full keyboard operation; visible focus; labelled controls; correct list semantics under virtualization (aria-setsize/posinset); respects prefers-reduced-motion; AA contrast in both themes.
- Security: render titles as text only (React default, no raw HTML); cap title length (200 chars).
- Quality: strict TypeScript, lint, unit tests for the store, component tests, one e2e smoke.
- Design (anti-slop): no purple/blue gradients, no emoji icons, no glassmorphism or card-in-card; one restrained palette, a real type pair, a defined spacing scale, tokens as CSS variables; considered empty state, hover and focus states, and subtle purposeful motion only.

## Architecture and contracts ← designed here
- Vite + React 18 + TS SPA. Reason: simplest standard toolchain for a client-only app.
- State: a single reducer-based store with a pure `tasksReducer` (add/edit/toggle/delete/restore/hydrate) plus selectors, exposed by context; persistence is a thin adapter subscribed to the store. Reason: pure logic is easily tested and the persistence is swappable.
- Contract `Task = { id: string; title: string; done: boolean; createdAt: number }`; storage key `hq-todo:v1`, value `{ version: 1, tasks: Task[] }`.
- Virtualization: @tanstack/react-virtual with fixed-ish row height and a measured fallback for wrapped titles. Reason: maintained, headless, so the design is ours.
- Styling: plain CSS with CSS-variable tokens (no UI kit) so the design is bespoke.
- Structure: `src/model` (types, reducer, selectors), `src/storage`, `src/components` (AddForm, TaskList, TaskRow, FilterBar, Toast), `src/styles` (tokens, base), `src/dev` (seed).

## Risks and how the plan handles them
- Inline edit inside a virtualized row loses state when the row unmounts: keep edit state keyed by task id in the store/UI state, not in row-local state.
- Variable row height from wrapped titles breaks virtualization: use measured sizing and test with long titles.
- "No AI slop" is subjective: define concrete tokens and rules up front (above), and have the user approve a design-direction question (Q2).
- Parallel work conflicts: the model and tokens are contracts built first; the components follow.

## Questions for the user (each with a suggested default)
See the questions list submitted with this spec (Q1–Q4).

## Assumptions
- "To do list... add, edit list" means full CRUD plus a virtualized list.
- Single-user, browser-only, English UI.
- TypeScript is acceptable (the PRD says only "React").
- Desktop and mobile responsive; latest evergreen browsers.