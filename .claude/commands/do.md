---
description: Make this change yourself, right away, on the checked-out branch: no task, work, sub agent or worktree; gate, commit, not pushed
argument-hint: '[what to do] [no gate]'
---

What the user wrote after `/do`: $ARGUMENTS

Typing `/do` is the owner's word that you make this change yourself, right away: no `yarn work` task or work, no sub agent, no worktree, on the branch that is checked out (`dev`). Only the owner chooses it; without it you still decide between a task and a work (CLAUDE.md, Works and tasks).

1. When the thing is plainly not a `/do` (it needs a decision of the owner, or is too large for one commit), say so first in one line with the reason, then do what the owner says.
2. A sub agent working on `dev` (the files `git status` shows changed are its): when your change touches none of them, make it all the same, stage only your own files (`git add <files>`, not `--all`), and when the gate fails only in its files, say so and ask. When your change touches one of them, ask the owner whether to make it in a worktree of its own.
3. Make the change, then commit it as [/commit](commit.md) says, changesets included, its gate (step 9) with the log in the scratchpad. No `Task:` or `Work:` line. Do not push. The words "no gate" after `/do` waive the gate for this use only.
4. Report what changed, the gate's result or that it was waived, and the commit hash.
