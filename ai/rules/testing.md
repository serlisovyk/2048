# Testing

Tests run on `node:test` with happy-dom; the why is in `ai/decisions/2026-12-15-automated-tests.md`.

## TDD

- **Red, green, refactor.** Write the failing test first and run it: it must fail for the right
  reason (the missing behavior, not a typo or a wrong import). Then write the smallest code that
  passes it, then refactor with the tests green. A test never seen failing proves nothing.
- A bug fix starts with a test that reproduces the bug; the fix is done when that test passes.
- A change of behavior first updates the test that describes it, then the code.
- The test is committed together with the code that passes it, in one `feat:` or `fix:` commit: no
  separate `test:` commit. Review can check test-first by running the new test against the parent
  commit, where it fails.
- A test for code that already exists (a gap in the coverage report) cannot fail first: it is its own
  `test:` commit, proven by breaking the line it covers and seeing it fail.

## Layout

- Tests live in `tests/`, never in `src/`, mirroring `src/scripts/`: the test of
  `src/scripts/game/Board.js` is `tests/game/Board.test.js`. One test file per class.
- `tests/main.test.js` loads the real page (`src/index.html`) and `main.js`: it covers the wiring, not
  the classes. A new object wired in `main.js` gets a line there.
- Code that runs on import (`themeHead.js`, `main.js`) is imported once per test file; a second set of
  conditions is a second file (`themeHead.stored.test.js`, `themeHead.system.test.js`).
- `tests/support/` holds the setup and every helper used by more than one test file. `setup.js` loads
  `css-stub.js` (a `.css` import becomes an empty module), happy-dom and `dialog.js` (happy-dom fires a
  dialog's `close` event inside `close()`, browsers queue it: so does the test). Helpers: `dom.js`
  (elements, key and pointer events, the next task), `fakes.js`, `fixtures.js`, `storage.js`, `page.js`.
  A helper only one file uses stays in that file; a helper a second file needs moves here, never copied.
- `tests/run.js` keeps the runner options: the files, the setup, the coverage gate.

## How to test

- Through the public API only: what a class returns, renders, stores or calls on what it was given.
  Never a private field, never the order of internal calls.
- A collaborator is a fake from `createFake`, a real `SafeStorage` over the happy-dom `localStorage`,
  or the real model class when it is cheap. `Math.random` and timers are mocked with `mock`, and
  restored after the test.
- A test sets up its own state: `localStorage.clear()` and `document.body.replaceChildren()` in its
  `beforeEach`, nothing carried from another test.
- `yarn test:coverage` stays at 100% of lines, branches and functions of `src/scripts/`. A line no
  test can reach through the public API is a design smell: inject what hides it (the save upgrade
  table of `SavedGameController`), never an `ignore` comment.
- A happy-dom gap is stubbed in the test that needs it; a gap every test hits is fixed in `setup.js`.
- `yarn test <file>` runs one file while working; `yarn test:coverage` before every commit.
