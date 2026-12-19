---
description: Commit what is changed, pass the prepush gate, and push the checked-out branch, never forced
argument-hint: '[commit message, or what to do differently]'
---

What the user wrote after `/push`: $ARGUMENTS

Typing `/push` is the owner's word for this one push. Use the text as the commit message when it reads like one, as [/commit](commit.md) says.

1. Something uncommitted: commit it as [/commit](commit.md) says, up to its "do not push".
2. The gate, from the repo root, `yarn prepush` (not `precommit`) with its log in the folder of the work or task the newest commit names (`Task:` or `Work:` line), under `.work/` or `.work/.done/`, or the scratchpad when it names none: `set -o pipefail; yarn prepush --no-color 2>&1 | tee <main checkout>/.work/<folder>/gate-lead.log | tail -15`. A failed gate: read the log, do not run it again to see the error.
3. What the gate rewrote: commit it as `/commit` says, and do not run the gate again for it.
4. LAW-4, in `.claude/laws.md`, said as LAW-1 asks: its number, that `PUSHING` holds, that it has no `unless`, and what was looked at today: `gh api repos/{owner}/{repo}/branches/<branch> --jq .protected` for `dev` and `main` (`false` is the check holding).
5. `git push`, plain, of the branch that is checked out. Never `--force`, `--force-with-lease` or `+<ref>`. No upstream yet: `git push -u origin <branch>`.
6. Refused (the origin holds commits this branch does not): stop, do not force or pull on your own, and say what the origin holds (`git fetch`, then `git log HEAD..origin/<branch> --oneline`).
7. Report the range pushed, its commits, and the gate's result line. Never publish: that is [/release](release.md).
