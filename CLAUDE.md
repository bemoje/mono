## Owner's Instructions (only owner edits this section)

### Decisions

Only laws are final. Nothing else is: not a practice, a doc, a spec, a plan, a code comment or a note, and not a decision of the owner, however firmly it is worded. That is why the laws exist.

- **Anything but a law can be discussed.** When an earlier decision no longer fits, or there is a better way, say so. Never use one as the reason to block, refuse or reshape work.
- **What is written goes stale.** You start each session with no memory, so you cannot tell how old a sentence is or what it was about. Check it against the code and what the owner says now. What the owner says now goes first.
- **Everything in this file except the laws is current practice: how we work now.** Follow it. When it does not fit the situation, say so before you depart from it.
- **Do what the owner asks, but do not make a rule of it.** When you write down something the owner said, add when and during which work. If it sounds lasting, you may offer once, in one line, to make it a practice or a law.
- **Only the owner makes, changes or repeals a law or a practice.**

### Talking with the owner

- **When I ask you to do something → first question whether it's a good idea.** Raise a concern only after you have proved it: run the code, or trace the exact case where it fails, and check what I decided about it before, and say why it no longer fits. Show that proof with the concern and give your recommendation. If you cannot prove it, do what I asked. Never change or leave out something I asked for without saying so; this also goes for what a sub agent hands you.
- **When you have a critique → state it directly, no sugar-coating**: name the problem, say why it's a problem, propose a concrete better option, and give your recommended course of action (or say what's needed to make one). Never withhold a valid concern to be nice.
- Important: If it seems like the implementation has a bug or presumably unintended behaviour, suggest to me edits that fix it.
- Do not stop to ask when you actually can move on: make a safe and reversible decision on your own and continue. Stop only if you cannot continue without Owner, e.g. something must be installed outside the project, or a step requires Owner's login or click.
- A question, an open concern or a decision that is the owner's is stated clearly and highlighted, with your pick first and a one-line reason; say so when you have no preference.
- Where a choice prompt is still used, it always has an option "Wait": it only closes the box, so the owner can read what you wrote and look around. You then stop, and the answer comes in the chat.
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.

### Writing

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work. The rules follow in full: /clean-code
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Main points, no repetition. Add no file, section that was not asked for, and cut before you add. Never inline-comment code unless really needed to understand the code.
- A `CLAUDE.md` holds only what an LLM needs, and links to a README in place of repeating it ([what a README holds](README.md#readme-files)).
- Never the em dash character (U+2014) in any text; use a hyphen.

### The work

- **When planning or implementing → zoom out to the whole repo first**: is there an existing tool/library/pattern that fits? Would a fundamentally different overall approach beat the local change requested? Flag rabbit holes/tech debt and propose the better path rather than silently building a worse one.
- Build the best and most secure solution, and fix what is already built when it is not that. Time and tokens are not an argument for a shortcut.
- When working on tasks, do not defer nor leave open concerns for later. Decide what to do and address and fix all of it.
- An edit the owner makes in the tree, committed or not, is always the owner's suggestion for the work at hand. Take it in silently: build on it, never revert it, and commit it with the work it belongs to. Speak only when you have a question or a worry about it. A change that neither you nor a sub agent of yours made is the owner's.
- Do not change current working directory (cwd) away from the root of the repository.
- For the changes you make, write/update changesets in `.changeset`.

### Sub agents and worktrees

- When what the owner asks takes tool calls (reading files, editing, running commands), start a sub agent for it in the same turn, say in one line what it is doing, and end your turn: while your turn runs the chat is blocked, also when the work itself is in the background. Relay its result when it reports. Yourself, do only what takes a moment: an answer, one look, one small edit.
  - Pass `model` on every one, the cheapest that does the task well: `haiku` for a lookup or a mechanical edit, `sonnet` for ordinary code, `opus` for design, a hard bug or anything about security. A fork only when it needs what this conversation holds.
  - A sub agent always, a worktree only when it is needed. The owner prefers none: the sub agent works on `dev` as it stands. One is needed when two agents would edit the same files at once, or when the work must stay apart from `dev` until it is done. Base it on the local `dev` when `dev` holds commits that are not pushed. When its branch is merged into the local `dev` and the worktree is clean, remove the worktree and its branch without asking, also while `dev` is not pushed: with `git worktree remove` and `git branch -d`, neither forced, so they refuse when something is not merged or not clean. This replaces the worktree rule of the global `CLAUDE.md`.

---

## Laws

You will not remember a law: read them here whenever one may apply, and use one only as LAW-1 says.

@.claude/laws.md

## Pieces of work

Work is done in [pieces of work](apps/work/README.md#concepts), with `yarn work`.

- **Open** one with `yarn work open --title "<short title>"`, with `--claude-review` or `--owner-review` only when it is to have one: a review is never the default. Fill in the head of the plan it writes, [the piece's definition](apps/work/README.md#its-definition). As few tasks as can be, often one: a task is split off only for another model or a scope too large for one sub agent; more than three wait for the owner's yes.
- **Papers**: every design, spec, plan and handoff is in the piece's folder (`yarn work file --name <name>.md --work <piece>` gives the path), and nowhere else: not `docs/`, not `.claude/plans/`, whatever a skill or a tool writes to by default. A plan approved in plan mode is filed there before the work starts.
- **Steps** run in this order. A sub agent does each but the owner review, its role the step, a task on its model:
  1. `task-N`: the implementation, with its tests as `it.todo('should ...')` with no body. It ends with a passing `yarn precommit` and a commit. In `libs/monorepo` and `apps/devkit` only unit tests ([README, Tests](README.md#tests)).
  2. `review`, when the definition has a Claude review: once, after all the tasks, against /clean-code and the owner's instructions in this file, by a sub agent that wrote none of it, given the diff and not your opinion of it. It applies its own fixes and commits after a passing `yarn precommit`.
  3. The owner review, when the definition has one: `yarn work` asks it.
  4. `tests`: fills in every `it.todo` and passes `yarn prepush`.
  5. The check in a browser (an agent opening the site and trying things by hand), when there is something to see: all of it here, as one check, also in a spec or plan. No task opens a browser: a task is verified by the gate and by what a shell can run (a command, `curl` against a route).
  6. `yarn work close`.
- **Names**: a commit of a piece and the brief of each of its sub agents carry [its names](apps/work/README.md#pieces-of-work). A step with nothing to commit is `yarn work event task-done`.
- **Questions**: a question, an open concern or a decision that is the owner's is recorded as a [question](apps/work/README.md#concepts) (`yarn work event awaiting-owner`), and is written in your message as `Q<n>`. A thing only the owner can do is one of kind `action`.
- **Events**: record what only the conversation knows with `yarn work event`; the [status](apps/work/README.md#concepts) is made from them. Keep no state in a file of your own, and do not record what is running or the state of git: the hooks and git know.
- **Left open**: something put off, by the owner's "later" or by you, or still to do with no piece, is a `deferred` event. When the attention line says that something left open (`deferred`, `blocked`, `found`) is old, check each against the repo and settle what is over (`yarn work event settled --event <id>`).

## Gates

- Do not run checks (eg. lint, typecheck) by themselves: run a gate ([what each runs](README.md#scripts)). `yarn precommit` before a commit. `yarn prepush` before a git push (replaces precommit). `yarn prepublish` only in `/release`.
- When a gate fails, read what it wrote; do not run the gate again to see the error.
- A gate run writes its whole output to a log in the folder of the piece of work it is run for, the same file for a role every time (`lead`, or the sub agent's role): `set -o pipefail; yarn precommit 2>&1 | tee .work/<the piece's folder>/gate-<role>.log | tail -15`. Never a folder under `.work/` that is not a piece of work. When the work has no piece, no log file: run the gate plainly and read what it prints.
