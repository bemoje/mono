---
description: Make this change yourself, right away, with no task, work or sub agent, then commit and push it
argument-hint: '[what to do]'
---

What the user wrote after `/do`: $ARGUMENTS

Typing `/do` is the owner's word that you make this change yourself, right away: no `yarn work` task or work, no sub agent, no worktree. Only the owner chooses it; without it you still decide between a task and a work (CLAUDE.md, Works and tasks).

1. When the thing is plainly not a `/do` (it needs a decision of the owner), say so first in one line with the reason, then do what the owner says.
2. A sub agent working on `dev` (the files `git status` shows changed are its): when your change touches one of them, ask the owner whether to make it in a worktree of its own, which then ends as a work with no `owner-review` does ([/work](work.md) steps 5 and 9). Otherwise make it all the same.
3. Make the change, then commit and push it as [/push](push.md) says, its gate included.
4. Report what changed and what was pushed.
