---
description: Start and run a work: write its spec with the owner, open it, build it in a worktree by sub agents, open its pull request, merge it unless the owner reviews it, close
argument-hint: '[what the work is]'
---

What the user wrote after `/work`: $ARGUMENTS

A work needs a spec ([concepts](../../dev/work/README.md#concepts)). Run `yarn work` from the repo root, never from a worktree.

1. **The spec is written by the owner and you, together, in the conversation. Never by a sub agent.** `yarn work spec --title "<short title>"` prints the path of a new spec with the lines of its subtasks to fill in.
2. **Subtasks** are a [definition](../../dev/work/README.md#its-definition) `### Subtask N: <title> (<kind>, <model>)`, in the order: one or more `build`, the `review`, an `owner-review` if the owner wants one (the merge is then theirs, step 9), the `tests` unless there is nothing to test, `gate: yarn prepush`, a `browser-check` only when the owner asks for one. As few builds as can be, often one: a second is for another model or a scope too large for one sub agent.
3. **Open no work before the owner's yes** to the spec, asked as a `Q<n>`, once: after an answer of changes, change the spec and talk on in the chat until the owner says yes; ask again only when the owner seems to have forgotten it.
4. `yarn work open --spec <file>` prints the handle `<h>`, its directory and the lines its commits and briefs carry. Not to start yet: stop here, with `yarn work hold <h> --until <a date first, or what it waits on>` (`--starts-itself` when the owner said it may), and go on at step 5 after `yarn work start <h>`. A started queued item it came from is tied to it: `yarn work start <queued item> --as <h>`.
5. **Worktree**, from the local `dev`: `git worktree add .claude/worktrees/<h> -b <h> dev`, then `(cd .claude/worktrees/<h> && yarn install)`. Any command of yours in the worktree runs so, in a subshell: your shell never leaves the repo root. Every sub agent works there; give each its absolute path.
   - **Pull request**: with the first commit on `<h>`, `git push -u origin <h>` in the worktree and `gh pr create --draft --base dev --head <h>`. Its text says what the work does and lists the subtasks as a checklist; no attribution lines.
6. **More than one build: a plan first**, by a sub agent with the brief `Work: <h>.plan`, into `yarn work file --name plan.md --work <h>`. It holds only what more than one subtask depends on (names, the data model, what one subtask hands the next, who owns which file), nothing per subtask. With one build there is no plan.
7. **Each subtask, in order, by a sub agent on its model**; `yarn work` refuses one out of order or on another model.
   - Its brief begins `Work: <h>.subtask-N`, then the subtask's text of the spec, the worktree path, what earlier subtasks handed over, and the gate command of step 8. Each commit of it but a merge ends with the lines `Work: <h>` and `Subtask: N`.
   - **Up to date**, in the brief of each sub agent of the work: at its start and again before its gate it runs, in the worktree, `git fetch origin`, `git pull --autostash --no-commit` (once `<h>` is pushed), `git merge --autostash --no-commit origin/dev` and `yarn install`. A merge one of them leaves to commit is committed at once, on its own: `git commit --no-edit --trailer "Work: <h>"`, with no `Subtask:` line. It resolves each conflict by what both sides mean, never taking one side blindly, gates on the merged tree, and reports what it merged and how it resolved each conflict.
   - `build`: the implementation, its tests as `it.todo('should ...')` with no body (only those of the [scope](../../README.md#test-scope); none when the work has no `tests`; a change to a site has the browser test of what changed among them), a changeset ([commit](commit.md)) for a published workspace, a passing `yarn precommit`, one commit.
   - `review`: once, after all builds, by a sub agent that wrote none of it, given the diff (`git diff origin/dev...<h>`), not your opinion. It applies its fixes and commits after a passing `yarn precommit`.
   - `owner-review`: no sub agent. `yarn work` asks the owner: run `yarn work views`, which prints how to ask them. Changes asked for are committed before it asks again.
   - `tests`: fills in every `it.todo`, passes `yarn prepush`; adds none the scope leaves out.
   - `gate`: you run it yourself in the worktree.
   - `browser-check`: a sub agent opens the site and tries things by hand, all as one check. No other subtask does so; a browser test is run as every test.
   - After each subtask, `git push` in the worktree and tick it in the pull request (`gh pr edit <h>`).
   - A worktree that a sub agent makes for itself gets no pull request.
   - A subtask that commits nothing: `yarn work event subtask-done --work <h> --subtask N --why "..."`.
8. **Gate**, in the worktree, logged to the work's directory in the main checkout: `(cd <worktree> && set -o pipefail; yarn precommit --no-color 2>&1 | tee <main checkout>/.work/<directory>/gate-<role>.log | tail -15)`; `yarn prepush` for the gate subtask. The role is `lead`, `merge` or `subtask-N`.
9. **All done**: `git fetch origin` in the worktree. If `git log <h>..origin/dev` prints anything, a sub agent with the brief `Work: <h>.merge` brings `<h>` up to date, as in step 7. `yarn prepush` passes there, then `git push` and `gh pr ready <h>`.
   - No `owner-review` subtask: merge it yourself, without asking, with `gh pr merge <h> --merge`: `yarn work` tells a merged work by a merge commit that names its branch.
   - With one: never merge it, or `<h>` into the local `dev`, yourself. Tell the owner with a question of kind `action`: review and merge it.
   - After the merge: `git pull` and `yarn install` in the main checkout, and when `git log origin/dev..dev` then prints anything, push as [/push](push.md) says. With `git log dev..<h>` empty (`git branch -d` alone checks only the pushed branch) and the worktree clean, `git worktree remove .claude/worktrees/<h>` and `git branch -d <h>`, neither forced; else ask. Then `git push origin --delete <h>` if GitHub still has it.
10. `yarn work close <h>`. Report what was built and each question that still waits.

A work given up: `gh pr close <h>` and `yarn work close <h> --given-up`; its worktree and branches go once the owner agrees to lose its commits.
