## Quick reference

- Important: If it seems like the implementation has a bug or presumably uninstended behaviour, suggest to me edits that fix it.
- Always load the skill `clean-code` (`.claude/skills/clean-code/SKILL.md`) before writing, changing, reviewing or refactoring TypeScript, and keep to it.
- Use `yarn` not `npm`
- Do not change current working directory (cwd) away from the root of the repository. To run commands in a specific workspace, use `yarn workspace <packageName> run <command>`.
- To _run a test file_, use `yarn test <filepath>`, eg. `yarn test libs/array/src/tests/file.test.ts`. It is a task (`yarn dk tasks test`): a test that passed and that no change affects is skipped, unless `--force` is added. Flags of vitest go after the paths: `yarn test <filepath> -t 'a name'`.
- To _run all tests in a workspace_, use `yarn test <workspace-dirpath>`, eg. `yarn test libs/array`.
- Where a choice prompt is still used, it always has an option "Wait": it only closes the box, so the owner can read what you wrote and look around. You then stop, and the answer comes in the chat. (The box holds four options: with three real choices, "Later" gives way and is typed instead.)
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.
- Before doing what is asked, ask yourself whether it is a good idea. If it is not, say so and give your recommendation first.
- State a critique directly: the problem, why it is one, a concrete better option, and what you recommend.
- Zoom out to the whole repository before planning or building: an existing tool, library or pattern that fits, or a different approach that beats the local change. Flag a rabbit hole or tech debt and propose the better path.
- Run anything slower than a few seconds in the background or in a subagent, and keep answering the owner meanwhile.
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Add no file, section or comment that was not asked for, and cut before you add.
- Never the em dash character (U+2014) in any text; use a hyphen.
- Commit as you go. When you finish a task, run slash-command: `.claude/commands/commit.md`

## Package naming convention

- Every workspace has the name it is published under on npm, the same in the repo and in the published package. The libs and devkit are in the `@bemoje/` scope (e.g. `@bemoje/array`, `@bemoje/devkit`); `pkg-runner` and `linkedin-resume` have no scope. Imports between workspaces use these names, resolved through the tsconfig path aliases and the workspace links.
- The private workspaces keep a name of their own: the root is `mono`, and `playground` is never published.

## Complete guide

See repo root [README](README.md) for code style and other guidelines and important information. Note that the [README](README.md) is auto-generated. To change the content, edit the [source template](docs/readmeTemplate.md) instead.
