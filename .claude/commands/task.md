---
description: Do a task right away: open it, one sub agent on dev does it with its tests, gate, commit, close
argument-hint: '[what the task is]'
---

What the user wrote after `/task`: $ARGUMENTS

A task is a thing done right away, with no spec, that belongs to no work ([concepts](../../apps/work/README.md#concepts)). It has no plan, subtasks, stage or review, and runs on `dev` with no worktree. When it needs more than one sub agent, one commit, or a decision of the owner, it is a work: stop and say so ([/work](work.md)).

1. `yarn work task --title "<short title>"` opens it and prints its names: the handle `<h>` (`t-<n>-<slug>`), its folder and the lines a commit and a brief carry.
2. One sub agent, on the cheapest model that does it well (CLAUDE.md, Sub agents and worktrees). Its brief begins with the line `Task: <h>`, then what to do and what to report. Pass `model`.
3. The sub agent writes the tests of what it changes with it, not as `it.todo`: in `libs/monorepo`, `apps/devkit` and `apps/work` only those of the [scope](../../README.md#tests). It ends with a passing gate and one commit that ends with the line `Task: <h>`:
   - The gate, from the repo root: `set -o pipefail; yarn precommit 2>&1 | tee <main checkout>/.work/<folder>/gate-task.log | tail -15`. A failed gate: read the log, do not run it again to see the error.
   - A change to a published workspace gets its changeset ([commit](commit.md)).
4. When it reports, `yarn work close <h>`. It is refused while an agent of the task runs or when its newest commit has no gate pass, and says why. A task given up is `yarn work close <h> --given-up`.
5. Relay what it did, in a few lines.

A task the dispatch hook opened for an agent with no brief line of its own is closed the same way once its agent has reported, and by itself when it has no commit.
