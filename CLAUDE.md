## Quick reference

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work.
- Important: If it seems like the implementation has a bug or presumably uninstended behaviour, suggest to me edits that fix it.
- When working on tasks, do not derfer nor leave open concerns for later. Decide what to do and address and fix all of it.
- Use `yarn` not `npm`
- Do not change current working directory (cwd) away from the root of the repository.
- Where a choice prompt is still used, it always has an option "Wait": it only closes the box, so the owner can read what you wrote and look around. You then stop, and the answer comes in the chat. (The box holds four options: with three real choices, "Later" gives way and is typed instead.)
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.
- Before doing what is asked, ask yourself whether it is a good idea. If it is not, say so and give your recommendation first.
- State a critique directly: the problem, why it is one, a concrete better option, and what you recommend.
- Zoom out to the whole repository before planning or building: an existing tool, library or pattern that fits, or a different approach that beats the local change. Flag a rabbit hole or tech debt and propose the better path.
- Run anything slower than a few seconds in the background or in a subagent, and keep answering the owner meanwhile.
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Add no file, section or comment that was not asked for, and cut before you add.
- Never the em dash character (U+2014) in any text; use a hyphen.
- For the changes you make, write/update changesets in `./changeset`.
- Do not run checks (eg. lint, typecheck) by themselves. Use `yarn precommit` for running gates required before committing. When your given tasks are completed, finally ensure `yarn prepush` also passes.
- Do not stop to ask when you actually can move on. Make a safe and reversible decision on your own and continue.
- Stop only if you cannot continue without Owner, e.g. something must be installed outside the project, or a step requires Owner's login or click.
- Answer briefly. Main points, no repetition.
- When Owner must make a decision, it must be stated clearly and highlighted.
- Build the best and most secure solution. Time and tokens are not an argument for a shortcut.
- If something already built is not the best solution, fix it.

## Docs

See repo root [README](README.md) for code style and other guidelines and important information. Note that the [README](README.md) is auto-generated. To change the content, edit the [source template](docs/readmeTemplate.md) instead.
