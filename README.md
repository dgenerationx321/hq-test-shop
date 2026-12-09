# hq-test-shop

Built with KDSah-HQ.

## Getting started

Requires Node 18+.

```
npm install
npm run dev     # start the dev server
npm run build   # type-check and build for production
npm run lint    # run ESLint
npm test        # run the Vitest suite
npm run test:e2e # run the Playwright smoke test (starts the dev server)
```

## End-to-end tests

`npm run test:e2e` runs `e2e/smoke.spec.ts` with Playwright in Chromium. It starts
the dev server itself (or reuses one already on port 5173). The first time, install
the browser with `npx playwright install chromium`. The spec covers add, edit,
complete, filter, delete with undo and reload persistence, then loads the 10,000
dev sample tasks and checks that only a small window of rows is rendered.
