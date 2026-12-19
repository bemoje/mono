---
description: Make this change yourself, right away, and nothing else: no task, work, sub agent, gate or commit
argument-hint: '[what to do]'
---

What the user wrote after `/do`: $ARGUMENTS

Typing `/do` is the owner's word that you make this change yourself, right away, and nothing else: no `yarn work` task or work, no sub agent, no worktree, no gate, no commit. Only the owner chooses it; without it you still decide between a task and a work (CLAUDE.md, Works and tasks).

1. When the thing is plainly not a `/do` (it needs a decision of the owner), say so first in one line with the reason, then do what the owner says.
2. A sub agent working on `dev` (the files `git status` shows changed are its): when your change touches one of them, ask the owner whether to make it in a worktree of its own. Otherwise make it all the same.
3. Make the change. Run no gate and commit nothing: it stays in the working tree and goes into the next commit made there.
4. Report what changed.
