---
description: Commit what is changed, pass the prepush gate, and push the checked-out branch, never forced
argument-hint: '[commit message, or what to do differently]'
---

What the user wrote after `/push`: $ARGUMENTS

Use the text as the commit message when it reads like one, as [/commit](commit.md) says.

First: while a sub agent is changing files in this checkout, wait for its report, so its uncommitted work is never committed.

1. Something uncommitted: commit it as [/commit](commit.md) says, up to its "do not push".
2. The gate, from the repo root, `yarn prepush` (not `precommit`) with its log in the directory of the work or task the newest commit names (`Task:` or `Work:` line), under `.work/` or `.work/.done/`, or the scratchpad when it names none or that directory is gone: `set -o pipefail; yarn prepush --no-color 2>&1 | tee <main checkout>/.work/<directory>/gate-lead.log | tail -15`. A failed gate: read the log, do not run it again to see the error.
3. What the gate rewrote: commit it as `/commit` says, and do not run the gate again for it.
4. `git push`, plain, of the branch that is checked out. Never `--force`, `--force-with-lease` or `+<ref>`. No upstream yet: `git push -u origin <branch>`.
5. Refused (the origin holds commits this branch does not): `git pull --no-rebase --no-edit`, a merge, never a rebase. Resolve a conflict by what both sides mean, never taking one side blindly, `yarn install` when the lock file or a `package.json` changed, and commit the merge. Then steps 2 to 4 on the merged tree. Stop only for a conflict you cannot resolve that way, and say what the origin holds (`git log HEAD..origin/<branch> --oneline`).
6. Report the range pushed, its commits, and the gate's result line; after a pull, also that it was needed, what was merged and how each conflict was resolved. Never publish: that is [/release](release.md).
