---
description: Start and run a work: write its spec with the owner, open it, build it in a worktree by sub agents, merge, close
argument-hint: '[what the work is]'
---

What the user wrote after `/work`: $ARGUMENTS

A work is one thing to be done that needs a spec ([concepts](../../apps/work/README.md#concepts)). Run `yarn work` from the repo root, never from a worktree.

1. **The spec is written by the owner and you, together, in the conversation. Never by a sub agent.** `yarn work spec --title "<short title>"` prints the path of a new spec with the lines of its subtasks to fill in. Its why, words and rules go above them.
2. **Its subtasks are a [definition](../../apps/work/README.md#its-definition)** `### Subtask N: <title> (<kind>, <model>)`, in the order: one or more `build`, the `review`, an `owner-review` if the owner wants one, the `tests`, `gate: yarn prepush`, a `browser-check` when there is something to see. A work always has the review, the tests and the gate. As few builds as can be, often one: a second is for another model or a scope too large for one sub agent. The model is the cheapest that does the subtask well (`haiku`, `sonnet`, `opus`, as CLAUDE.md says).
3. **The owner says yes to the spec. Open no work before it.** Only the owner's yes in the conversation counts.
4. `yarn work open --spec <file>` opens it, and prints its names: the handle `<h>`, its folder, and the lines its commits and its briefs carry. A spec with a problem is refused with each problem named: fix the spec and open again.
5. **Its worktree**, from the local `dev`: `git worktree add .claude/worktrees/<h> -b <h> dev`, then `(cd .claude/worktrees/<h> && yarn install)`. Any command of yours in the worktree is run so, in a subshell: your shell never leaves the repo root. Every sub agent of the work works there; give each its absolute path.
6. **More than one build: the plan first.** A sub agent with the brief `Work: <h>.plan`, on a model you pick, writes it into the work's folder (`yarn work file --name plan.md --work <h>` gives the path). It holds only what more than one subtask depends on (names, the data model, what one subtask hands the next, who owns which file) and nothing per subtask: each builder works out its files and steps from the spec and the code. With one build there is no plan: the builder designs it. `yarn work` refuses the first build until the plan is there.
7. **Each subtask, in order, by a sub agent on its model.** `yarn work` refuses a subtask out of order or on another model, and says what is owed.
   - Its brief begins with the line `Work: <h>.subtask-N`, then the subtask's text of the spec, the worktree path, what the earlier subtasks handed over, and the gate command of step 8. Ask it to report what it did and anything that looks wrong; it leaves nothing open. Each commit of it ends with the lines `Work: <h>` and `Subtask: N`: that commit is what makes the subtask done.
   - `build`: the implementation, its tests as `it.todo('should ...')` with no body. It ends with a passing `yarn precommit` and one commit. In `libs/monorepo`, `apps/devkit` and `apps/work` only the tests of the [scope](../../README.md#tests). A change to a published workspace gets its changeset ([commit](commit.md)).
   - `review`: once, after all the builds, against /clean-code and the owner's instructions in CLAUDE.md, by a sub agent that wrote none of it, given the diff (`git diff dev...<h>`) and not your opinion of it. It applies its own fixes and commits after a passing `yarn precommit`.
   - `owner-review`: no sub agent. `yarn work` asks the owner as a question; the work waits for the answer, and changes asked for are committed before it is asked again.
   - `tests`: fills in every `it.todo` and passes `yarn prepush`. It adds none the [scope](../../README.md#tests) leaves out of a dev-only workspace.
   - `gate`: you run it yourself in the worktree once the subtask before it is done. Its pass is recorded by the gate script.
   - `browser-check`: a sub agent opens the site and tries things by hand, all of it as one check. No other subtask opens a browser: a build is verified by the gate and by what a shell can run.
   - A subtask that commits nothing is done by `yarn work event subtask-done --work <h> --subtask N --why "..."`.
8. **The gate** of a subtask runs in the worktree and logs to the work's folder, which is in the main checkout: `(cd <worktree> && set -o pipefail; yarn precommit 2>&1 | tee <main checkout>/.work/<folder>/gate-<role>.log | tail -15)` with `yarn prepush` for the gate subtask. The role is `lead`, or the subtask's `subtask-N`. `yarn work gate-log` follows it live. A failed gate: read the log, do not run it again to see the error.
9. **When every subtask is done**: `dev` moved since the branch was made means `git merge dev` in the worktree, `yarn install` and `yarn prepush` again. Then, in the main checkout, `git merge <h>` into `dev`. Then, the branch being merged and the worktree clean, `git worktree remove .claude/worktrees/<h>` and `git branch -d <h>`, neither forced: they refuse when something is not merged or not clean, and then you ask. Do not push unless the owner asks.
10. `yarn work close <h>` closes it. A refusal says what the work still owes. Report to the owner what was built, and each of their questions that still waits.

Questions, events and what is left open: as CLAUDE.md says. A work given up is `yarn work close <h> --given-up`, and its worktree and branch go the same way once the owner agrees to lose its commits.
