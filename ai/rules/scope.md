# Scope Rules

This is a small educational frontend game. Improve it without turning it into a
larger application template.

## Do Not Add Without Explicit Request

- React, Vue, Angular, or another UI framework
- TypeScript
- Tailwind, Bootstrap, or a component library
- An icon font or icon library (icons are inline SVG)
- Client-side routing
- Backend integrations
- Analytics scripts
- Authentication
- Server state libraries
- A test framework other than `node:test`, or a browser test runner

Tooling that **is** in scope, and already in the repo: ESLint, a Husky + lint-staged
pre-commit hook, GitHub Actions CI with a bundle size check, and tests on `node:test` with
happy-dom and a 100% coverage gate.

Features the author already rejected are listed in
`ai/decisions/2026-10-10-rejected-features.md` — do not propose them again.

## Prefer

- Small HTML, CSS, and JavaScript improvements
- Accessibility fixes tied to the existing game UI
- Responsive keyboard and touch controls
- Production build improvements that directly help the static game
- Practical performance optimizations

## Tradeoffs

- If a tool adds more maintenance than value, do not add it.
- If an optimization makes the source harder to understand, reconsider it.
- If a change is only useful for a much larger project, leave it out.
