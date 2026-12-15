# Tests on `node:test` and happy-dom, 100% coverage of `src/scripts/`

Date: 2026-12-15 · Status: accepted

## Context

`2026-10-10-no-automated-tests.md` kept the project without tests. The author reversed it: the repo is
a portfolio piece, and the merge rules, saves, controllers and views were only checked by hand.

## Decision

- The runner is Node's built-in `node:test` with `node:assert/strict` and its `mock` (functions,
  `Math.random`, timers). No Vitest or Jest: plain ESM needs no transform.
- The DOM is happy-dom, registered on `globalThis` by `tests/support/setup.js` for every test process. The setup
  also stubs `.css` imports and queues a dialog's `close` event as browsers do.
- Work is test-driven: a failing test first, then the code, committed together (no separate `test:`
  commit); a bug starts with a test that reproduces it. Tests written after the code describe what it
  does, not what it should do.
- Tests live in `tests/`, mirroring `src/scripts/`, so `src/` holds only what ships; shared helpers
  live in `tests/support/`. Rules: `ai/rules/testing.md`.
- `yarn test:coverage` fails below 100% of lines, branches and functions of `src/scripts/`; CI runs it.
  Both scripts call `tests/run.js`, which keeps the runner options in one readable place.
- Code changes only where a line is unreachable from the public API: the save upgrade table comes
  through the `SavedGameController` constructor, with the empty table as the default.

## Consequences

- Every change keeps the gate at 100%: new or changed code comes with its tests.
- Rejected: tests next to the class (`*.test.js` in `src/`) and a folder per class with an `index.js`
  re-export (every import and file would move for no behavior).
- Node only counts files a test loaded; `tests/main.test.js` loads every script, so a new class wired in
  `main.js` is counted.
- No browser test runner (Playwright): playing the game in `yarn dev` stays part of verification.
