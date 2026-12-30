---
description: Do a task right away: open it, one sub agent on dev does it with its tests, gate, commit, close, push
argument-hint: '[what the task is]'
---

What the user wrote after `/task`: $ARGUMENTS

A task is done right away, with no spec, no plan, no worktree, on `dev` ([concepts](../../dev/work/README.md#concepts)). Needing more than one sub agent, one commit, or a decision of the owner makes it a work: stop and say so ([/work](work.md)).

1. `yarn work task --title "<short title>"` prints the handle `<h>` (`t-<n>-<slug>`), its directory and the lines a commit and a brief carry. Not to start yet: stop here, with `yarn work hold <h> --until <a date first, or what it waits on>` (`--starts-itself` when the owner said it may), and go on after `yarn work start <h>`. A started queued item it came from is tied to it: `yarn work start <queued item> --as <h>`.
2. One sub agent, with `model`. Its brief begins `Task: <h>`.
3. It writes the tests of what it changes with it, not as `it.todo` (only those of the [scope](../../README.md#test-scope)), a changeset ([commit](commit.md)) for a published workspace, and ends with a passing gate and one commit whose last line is `Task: <h>`, which it does not push. The gate, from the repo root: `set -o pipefail; yarn precommit --no-color 2>&1 | tee <main checkout>/.work/<directory>/gate-task.log | tail -15`.
4. When it reports, `yarn work close <h>`; refused while an agent of the task runs or when its newest commit has no gate pass. Given up: `yarn work close <h> --given-up`.
5. Push as [/push](push.md) says (not for a task given up), and relay what it did, in a few lines.

A task the dispatch hook opened for an agent with no brief line of its own is closed the same way once its agent has reported, and by itself when it has no commit.
