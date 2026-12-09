# hq-test-shop

A small, complete to-do list in the browser. Add, edit, complete and delete tasks,
filter them, and keep them across reloads. The list is virtualized, so it stays
smooth with 10,000 tasks. There is no backend: everything lives in `localStorage`.

Built with KDSah-HQ.

## Features

- **Add** a task with Enter or the Add button. Empty titles are rejected and the
  input refocuses.
- **Edit** a title inline: Enter or blur saves, Esc cancels, an empty edit keeps the
  old title.
- **Complete** a task with its checkbox. Done tasks get a distinct but readable style.
- **Delete** with a 5-second Undo toast.
- **Filter** by All, Active or Done, with an "N left" counter.
- **Virtualized list**: only the visible rows (plus a small overscan) are in the DOM.
- **Persistence** in `localStorage` with a versioned schema and a safe fallback on
  corrupt data.
- **Light and dark theme**, following the system by default with a manual toggle.
- **Accessible**: full keyboard operation, visible focus, labelled controls, list
  semantics under virtualization (`aria-setsize` / `aria-posinset`), reduced-motion
  support and AA contrast in both themes.
- **Dev seed tool** that loads 10,000 sample tasks (development builds only).

## Stack

- React 18 and TypeScript (strict), built with Vite
- [`@tanstack/react-virtual`](https://tanstack.com/virtual) for list virtualization
- Plain CSS with CSS-variable design tokens (no UI kit)
- Self-hosted fonts: Fraunces (display) and Hanken Grotesk (body)
- Vitest and Testing Library for unit and component tests
- Playwright for the end-to-end smoke test
- ESLint with `typescript-eslint`

## Setup

Requires Node 18+.

```
npm install
npm run dev
```

The dev server starts at <http://localhost:5173>.

## Scripts

| Command             | What it does                                                        |
| ------------------- | ------------------------------------------------------------------- |
| `npm run dev`       | Start the Vite dev server.                                          |
| `npm run build`     | Type-check (`tsc -b`) and build for production into `dist/`.        |
| `npm run lint`      | Run ESLint over the project.                                        |
| `npm test`          | Run the Vitest unit and component suite once (excludes `e2e/`).     |
| `npm run test:e2e`  | Run the Playwright smoke test. It starts the dev server itself.     |

### End-to-end tests

`npm run test:e2e` runs `e2e/smoke.spec.ts` in Chromium. It starts the dev server on
port 5173, or reuses one that is already running there (outside CI). The first time,
install the browser:

```
npx playwright install chromium
```

The spec covers add, edit, complete, filter, delete with undo and reload persistence.
It then loads the 10,000 dev sample tasks and checks that only a small window of rows
is rendered.

## Dev seed tool

In development (`npm run dev`) a button labelled **Load 10,000 sample tasks (dev)**
appears in the app. Clicking it replaces the current list with 10,000 generated tasks,
which is the quickest way to see virtualization at work. Open the browser's element
inspector on the list: only a few dozen rows are in the DOM.

- The tasks come from `makeSeedTasks()` in `src/dev/seed.ts`. They are deterministic:
  ids are `seed-0` to `seed-9999`, every 5th task is done, and every 7th title is long
  enough to wrap.
- The replacement goes through the normal store, so it is saved to `localStorage` like
  any other change. **It overwrites your existing tasks.** Delete the `hq-todo:v1` key
  (see below) or delete tasks to get back to a clean list.
- The button is only rendered when `import.meta.env.DEV` is true and is loaded with a
  dynamic import, so `npm run build` leaves it out of the production bundle.

## Storage

Tasks are stored in `localStorage` under the key **`hq-todo:v1`**:

```json
{
  "version": 1,
  "tasks": [
    { "id": "string", "title": "string", "done": false, "createdAt": 1700000000000 }
  ]
}
```

| Field       | Type      | Notes                                                    |
| ----------- | --------- | -------------------------------------------------------- |
| `id`        | `string`  | Non-empty and unique within the list.                    |
| `title`     | `string`  | Trimmed, at most 200 characters, never empty.            |
| `done`      | `boolean` |                                                          |
| `createdAt` | `number`  | Milliseconds since the Unix epoch. New tasks go on top.  |

Behaviour worth knowing:

- Saves are debounced by 300 ms and flushed when the page is hidden or the app unmounts.
- Loading never throws. Corrupt JSON, a `version` other than `1` or a wrong shape gives
  an empty list. Invalid or duplicate items are dropped, and long titles are truncated.
- Writing never throws either. A full or blocked storage just means changes are not saved.
- The app does not overwrite stored data with its pre-load state on startup.
- The theme choice is stored separately under `tasks:theme` (`light` or `dark`). When
  the key is absent the app follows the system setting.

To reset the app, run `localStorage.removeItem('hq-todo:v1')` in the browser console
and reload.

## Folder structure

```
src/
  main.tsx, App.tsx, App.css   App shell and wiring
  model/                       Task types, pure reducer, selectors, context store
  storage/                     localStorage adapter and debounced persistence hook
  components/                  AddForm, FilterBar, TaskList, TaskRow, Toast,
                               ThemeToggle, EmptyState (each with CSS and tests)
  styles/                      tokens.css, base.css, fonts.css
  dev/                         Dev-only seed tool (not in production builds)
  test/                        Vitest setup
e2e/                           Playwright smoke test
docs/prd/                      PRD, answers and the spec
```

State is a single reducer (`src/model/reducer.ts`) exposed through context. Its
actions are add, edit, toggle, delete, restore (undo), hydrate and the inline-edit
actions. Persistence is a thin adapter subscribed to the store. Inline-edit state is
kept in the store rather than in the row, so it survives rows unmounting while you
scroll.

## Design principles

The look is deliberate rather than generic: warm paper, near-black ink and a single
ink-green accent.

- **Restrained palette.** One accent, no gradients, no glassmorphism, no emoji icons,
  no cards inside cards.
- **Borders, not shadows.** Structure comes from 1px lines and spacing.
- **A real type pair.** Fraunces for headings, Hanken Grotesk for text.
- **Everything is a token.** Colour, type, spacing, radii, focus and motion are CSS
  variables in `src/styles/tokens.css`. Components use tokens, not raw values.
- **Accessible by default.** AA contrast in both themes, a visible focus ring, and
  control outlines that meet 3:1. The contrast ratios are listed at the top of
  `tokens.css`.
- **Purposeful motion only**, and none when `prefers-reduced-motion` is set.

### Token overview

All tokens are defined in `src/styles/tokens.css`.

| Group      | Tokens                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------- |
| Colour     | `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-done`, `--color-border`, `--color-border-strong`, `--color-accent`, `--color-on-accent`, `--color-danger`, `--color-focus` |
| Fonts      | `--font-display`, `--font-body`                                                          |
| Type scale | `--text-xs` (0.8125rem) to `--text-2xl` (2.5rem), `--leading-tight`, `--leading-body`, `--weight-regular`, `--weight-medium`, `--weight-bold` |
| Spacing    | `--space-1` (0.25rem) to `--space-8` (4rem), on a 4px base                               |
| Shape      | `--radius-sm` (2px), `--radius-md` (4px), `--radius-lg` (8px), `--border-width`, `--border`, `--border-control` |
| Focus      | `--focus-width`, `--focus-offset`, `--focus-ring`                                        |
| Motion     | `--duration-fast` (120ms), `--duration-base` (200ms), `--ease-standard`                  |
| Layout     | `--content-width` (40rem)                                                                |

**Theming.** Light is the default. Dark applies when the system prefers it, unless the
page is forced to light. The toggle sets `data-theme="light"` or `data-theme="dark"`
on `<html>`, which wins over the system preference, and choosing "system" removes the
attribute. Only the colour tokens change between themes.
