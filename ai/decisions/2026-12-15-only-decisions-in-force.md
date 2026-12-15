# Only decisions in force are kept; plans and prompts stay public

Date: 2026-12-15 · Status: accepted

## Context

`ai/decisions/` kept every record forever: a replaced one only changed its `Status` line, so 8 of 58
records described what the project no longer does. A reader had to skip them, and the records in
force carried notes about them. The author also weighed taking `ai/superpowers/` (the plans and
specs of past tasks) and `ai/prompts/` out of the public repo, to make `ai/` lighter next to the code.

## Decision

- A record replaced in full by a newer one is deleted; the git history keeps it. A record that named
  it drops the name. A record replaced in part stays, marked `partly superseded by <file>`.
- `ai/superpowers/` and `ai/prompts/` stay in the repo as they are: they show how every task was
  planned and run, as in the author's other repos, and the workflow keeps committing a plan before code.

## Consequences

- `ai/decisions/` holds only what is in force; the index needs no "superseded" section.
- The plans are history and are not edited when a record they name is deleted.
- Rejected: moving the plans and prompts to a local ignored folder, to Linear documents or to an
  orphan branch (each changes the workflow, and the author wants the process visible).
