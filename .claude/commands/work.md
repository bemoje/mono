---
description: Start and run a work: write its spec, open it with its worktree, build it by sub agents, land it on dev
argument-hint: '[what the work is]'
---

What the user wrote after `/work`: $ARGUMENTS

A work is one thing to be done, with a spec, subtasks and a worktree of its own ([concepts](../../dev/work/README.md#concepts)). Run `yarn work` from the repo root, never from a worktree.

1. **What it holds** you decide, by what is to be done.
   - Two lines say it: one build and no spec to write, `yarn work open --title "<short title>" --text "<what is to be done>" --model <model>`.
   - Larger or riskier: a spec, written in the conversation, by you and, where it holds a decision of theirs, with the owner. **Never by a sub agent.** `yarn work spec --title "<short title>"` prints the path of a new one with the lines of its subtasks to fill in, and `yarn work open --spec <file>` opens it.
   - **Subtasks** are a [definition](../../dev/work/README.md#its-definition) `### Subtask N: <title> (<kind>, <model>)`, in the order they are done, of what makes sense: `build`, `review`, `tests`, `browser-check` and `owner-review` (each of these two only when the owner asks for one), `gate: yarn prepush`. As few builds as can be, often one: a second is for another model or a scope too large for one sub agent. One is added to an open work by `yarn work subtask <h> --add "<title> (<kind>, <model>)"`.
2. **The owner's yes** to the spec is asked only when the work holds a decision of the owner's, or came out of talking it through with them: as a `Q<n>`, before `open`, once. After an answer of changes, change the spec and talk on in the chat until the owner says yes; ask again only when the owner seems to have forgotten it.
3. **Open.** What it comes from (another work, a question, something left open or said) is named with `--from <work or event>`, in either form. `open` prints the handle `<h>`, its directory, the lines its commits and briefs carry, and its worktree, `.claude/worktrees/<h>` on a branch `<h>` from the local `dev`, installed. Not to start yet: stop here, with `yarn work hold <h> --until <a date first, or what it waits on>` (`--starts-itself` when the owner said it may), and go on after `yarn work start <h>`. A started queued item it came from is tied to it: `yarn work start <queued item> --as <h>`.
4. **More than one build: a plan first**, by a sub agent with the brief `Work: <h>.plan`, into `yarn work file --name plan.md --work <h>`. It holds only what more than one subtask depends on (names, the data model, what one subtask hands the next, who owns which file), nothing per subtask. With one build there is no plan.
5. **Each subtask, in order, by a sub agent on its model**; `yarn work` refuses one out of order or on another model.
   - Its brief begins `Work: <h>.subtask-N`, then the subtask's text of the spec, the absolute path of the worktree, what earlier subtasks handed over, and the gate command of step 6. Each commit of it but a merge ends with the lines `Work: <h>` and `Subtask: N`.
   - A sub agent writes only in the worktree of its work, in the work's directory and outside the repository: the [write guard](../../dev/work/README.md#the-stops) refuses the rest. One whose brief has no `Work:` line is a lookup, and writes nothing there but in a worktree made for itself.
   - Any command of yours in the worktree runs in a subshell: your shell never leaves the repo root.
   - A sub agent, and you, never sleep to wait for what the work app knows: [`yarn work wait`](../../dev/work/README.md#waiting) `gate <h>`, `agent <h>`, `answer Q<n>` or `landed <h>` returns the moment it happens. Give the shell call a longer timeout than the `--limit` (`--limit 9m` with 600000 ms), or run it in the background.
   - A sub agent commits and does not push, nor take `dev` in: one that needs what `dev` got runs `git rebase refs/heads/dev` in the worktree at its start. A work with an `owner-review` goes by step 8 instead.
   - `build`: the implementation, its tests (only those of the [scope](../../README.md#test-scope); a change to a site has the browser test of what changed among them), as `it.todo('should ...')` with no body when a `tests` subtask follows and written in full when none does, a changeset ([commit](commit.md)) for a published workspace, a passing `yarn precommit`, one commit.
   - `review`: once, after all builds, by a sub agent that wrote none of it, given the diff (`git diff dev...<h>`), not your opinion. It applies its fixes and commits after a passing `yarn precommit`.
   - `owner-review`: no sub agent. `yarn work` asks the owner: run `yarn work views`, which prints how to ask them. Changes asked for are committed before it asks again.
   - `tests`: fills in every `it.todo`, passes `yarn prepush`; adds none the scope leaves out.
   - `gate`: `land` runs it. Only when a subtask follows it, you run it yourself in the worktree.
   - `browser-check`: a sub agent opens the site and tries things by hand, all as one check. No other subtask does so; a browser test is run as every test.
   - A subtask that commits nothing: `yarn work event subtask-done --work <h> --subtask N --why "..."`.
6. **Gate**, in the worktree: `(cd <worktree> && yarn precommit)`; `yarn prepush` for the gate subtask. Run it plain: it writes its own log, and on a failure prints the last lines of the failed step and the path of that log.
7. **Land**: `yarn work land <h>`, from the main checkout, in the background, as its gate may outlast a shell call; wait for it with `yarn work wait landed <h>`. It rebases the branch on `dev`, passes `yarn prepush` (and commits what that rewrote), fast-forwards `dev`, pushes it, removes the worktree and the branch and closes the work, nothing forced. It stops saying why; settle that and run it again, which goes on.
   - A rebase in conflict: a sub agent with the brief `Work: <h>.rebase` resolves it in the worktree by what both sides mean, never taking one side blindly, `git add`s each file and ends it with `git -c core.editor=true rebase --continue`.
   - Merge commits on the branch: a sub agent with the brief `Work: <h>.merge` runs `git merge refs/heads/dev` in the worktree and resolves it the same way.
   - A failed gate: a sub agent with the brief `Work: <h>.fix` mends it and commits, ending `Work: <h>` and `Subtask: none`.
8. **A work with an `owner-review`** has a pull request, and is merged by the owner, never by you.
   - With the first commit on `<h>`: `git push -u origin <h>` in the worktree and `gh pr create --draft --base dev --head <h>`. Its text says what the work does and lists the subtasks as a checklist; no attribution lines. After each subtask, `git push` and tick it (`gh pr edit <h>`).
   - **Up to date**, in the brief of each sub agent of it: at its start and again before its gate it runs, in the worktree, `git fetch origin`, `git pull --autostash --no-commit` (once `<h>` is pushed), `git merge --autostash --no-commit origin/dev` and `yarn install`. A merge one of them leaves to commit is committed at once, on its own: `git commit --no-edit --trailer "Work: <h>"`, with no `Subtask:` line. It resolves each conflict by what both sides mean, gates on the merged tree, and reports what it merged and how.
   - `yarn work land <h>` merges `origin/dev` into the branch in place of the rebase (a conflict: a sub agent with the brief `Work: <h>.merge` resolves it, `git add`s each file and ends it with `git commit --no-edit`), passes `yarn prepush`, pushes, marks the pull request ready and stops. Tell the owner with a question of kind `action`: review and merge it.
   - Once merged, run `yarn work land <h>` again: it brings `dev` to the origin's, removes the worktree and the branches and closes.
9. Report what was built and each question that still waits.

A work given up: `yarn work close <h> --given-up`, after `gh pr close <h>` when it has a pull request. Its worktree and branch go with it when nothing would be lost; else they are left, until `--lose-commits` once the owner agrees to lose them.
