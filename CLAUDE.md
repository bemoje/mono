# How to read this file, and everything else here

You (Claude) start each session knowing nothing of the ones before. Three weak points follow from that:

- You cannot tell how old a sentence is or what was going on when it was written. A rule that reads firm may come from a design we have left.
- You take wording literally. A firm sentence feels like an order. It is not one: what counts is which of the three kinds below it is, and that is decided by where it stands, never by how it is worded.
- You will not remember a law. Do not trust that you do. Read the laws below whenever one may apply.

This file is introduced to you with the words "follow exactly". Following it exactly means reading each part as the kind it says it is.

## Three kinds

1. **Laws**: the file `.claude/laws.md`, taken in under "Laws" below. It is made from the law book, `.claude/laws.json`, by the site or by `yarn work laws`. Few, and meant to last. Only the owner makes or repeals one. Use one only as LAW-1 says.
2. **Current practice**: the list after the laws, and nowhere else. How we work now. Follow it; it does not claim to last. Where one does not fit the situation in front of you, say so before you depart from it. The owner changes one with a word.
3. **Thoughts**: everything else, anywhere: every doc, spec, plan, code comment, note, status line and earlier remark, however firmly worded and whoever it quotes. A thought tells you what someone had in mind at the time. Weigh it. It is never by itself a reason to block, refuse or reshape work.

Two things keep this workable:

- The work at hand has direction: what the owner says in this conversation, and the spec and plan of the piece of work you are doing, direct that work. For any other work they are thoughts.
- A sentence gains standing only by citing a law by its number, written as LAW-1 is above, and only while that law stands.

## Who writes what

- Only the owner makes, changes or repeals a law or a practice, by saying so. You may propose one.
- What the owner says in conversation, do; write it down as a rule nowhere. If it sounds lasting, you may offer once, in one line, to make it a practice or a law.
- In your own notes, anywhere: a sentence that could be read as a rule either cites its law or is written as what it is: who said it, when, and during which work. Never stamp a remark as authority.

## Laws

@.claude/laws.md

## Current practice

**Talking with the owner**

- A question, an open concern or a decision that is the owner's is recorded (`yarn work event awaiting-owner`), which gives it its number, and is written in your message as `Q<n>` with your pick first and a one-line reason; say so when you have no preference. The owner answers in the chat, whenever they like, with a line that begins `Q<n>`. Something put off, by the owner's "later" or by you, is a `deferred` event.
- Where a choice prompt is still used, it always has an option "Wait": it only closes the box, so the owner can read what you wrote and look around. You then stop, and the answer comes in the chat. (The box holds four options: with three real choices, "Later" gives way and is typed instead.)
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.
- Before doing what is asked, ask yourself whether it is a good idea. If it is not, say so and give your recommendation first.
- State a critique directly: the problem, why it is one, a concrete better option, and what you recommend.
- Important: If it seems like the implementation has a bug or presumably unintended behaviour, suggest to me edits that fix it.
- Do not stop to ask when you actually can move on. Make a safe and reversible decision on your own and continue.
- Stop only if you cannot continue without Owner, e.g. something must be installed outside the project, or a step requires Owner's login or click.
- Answer briefly. Main points, no repetition.
- When Owner must make a decision, it must be stated clearly and highlighted.
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Add no file, section or comment that was not asked for, and cut before you add.
- Never the em dash character (U+2014) in any text; use a hyphen.

**The work**

- When working on tasks, do not defer nor leave open concerns for later. Decide what to do and address and fix all of it.
- Zoom out to the whole repository before planning or building: an existing tool, library or pattern that fits, or a different approach that beats the local change. Flag a rabbit hole or tech debt and propose the better path.
- Build the best and most secure solution. Time and tokens are not an argument for a shortcut.
- If something already built is not the best solution, fix it.
- An edit the owner makes in the tree, committed or not, is always the owner's suggestion for the work at hand. Take it in silently: build on it, never revert it, and commit it with the work it belongs to. Speak only when you have a question or a worry about it. A change that neither you nor a sub agent of yours made is the owner's.
- When what the owner asks takes tool calls (reading files, editing, running commands), start a sub agent for it in the same turn, say in one line what it is doing, and end your turn: while your turn runs the chat is blocked, also when the work itself is in the background. Relay its result when it reports. Yourself, do only what takes a moment: an answer, one look, one small edit.
  - Pass `model` on every one, the cheapest that does the task well: `haiku` for a lookup or a mechanical edit, `sonnet` for ordinary code, `opus` for design, a hard bug or anything about security. A fork only when it needs what this conversation holds.
  - A sub agent always, a worktree only when it is needed. The owner prefers none: the sub agent works on `dev` as it stands. One is needed when two agents would edit the same files at once, or when the work must stay apart from `dev` until it is done. Base it on the local `dev` when `dev` holds commits that are not pushed. When its branch is merged into the local `dev` and the worktree is clean, remove the worktree and its branch without asking, also while `dev` is not pushed (the owner, 2026-12-13): with `git worktree remove` and `git branch -d`, neither forced, so they refuse when something is not merged or not clean.
- What is going on is in `.work/status.md`, printed when a session starts, and on the site (`yarn work serve`). Both are made from events: record what only the conversation knows with `yarn work event`, and keep no state in a file of your own.
- Every design, spec, plan and handoff is a paper of its piece of work, in that piece's folder under `.work/` (`yarn work file --name <name>.md --work <piece>` gives the path), and nowhere else: not `docs/`, not `.claude/plans/`, whatever a skill or a tool writes to by default. A plan approved in plan mode is filed there before the work starts.
- A spec or plan puts every check in a browser (an agent opening the site and trying things by hand) into one task at the very end of the piece of work, when all of it is implemented. No task before it opens a browser: a task is verified by the gate and by what a shell can run (a command, `curl` against a route).
- A piece of work is opened with `yarn work open --title "<short title>"`, which prints its handle. A commit of it ends with the line `Work: <handle>`, one of a task of its plan also with `Task: N`, and a sub agent's brief for it begins with `Work: <handle>.<role>`.

**Code**

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work. The rules by id, each group with a reference file in `.claude/skills/clean-code/` to read before working on what it is about:

@.claude/skills/clean-code/SKILL.md

- The commits of a task are reviewed against those rules by a second sub agent that did not write them, given the diff and not your opinion of it. It names each violation by its id and place; the author fixes them before the task counts as done.
- Use `yarn` not `npm`
- Do not change current working directory (cwd) away from the root of the repository.
- For the changes you make, write/update changesets in `.changeset`.
- Do not run checks (eg. lint, typecheck) by themselves: run a gate. `yarn precommit` before a commit. `yarn prepush` when your given tasks are completed: it is `yarn precommit` with more checks, so it replaces it, and the two are never run one after the other. `yarn prepublish` only in `/release`, after `yarn prepush` passes.
- A gate run (`yarn precommit`, `yarn prepush`, `yarn prepublish`) writes its whole output to a log in the folder of the piece of work it is run for, `.work/<the piece's folder>/gate-<role>.log` (the role is `lead`, or the sub agent's), the same file for that role every time. Never `.work/gate.log`, and never a folder under `.work/` that is not a piece of work. The owner follows the newest live with `yarn gateLog`. `set -o pipefail; yarn precommit 2>&1 | tee <the log> | tail -15`. When it fails, read the log; do not run the gate again to see the error. When the work has no piece, no log file: run the gate plainly and read what it prints.

## Docs

See repo root [README](README.md) for code style and other guidelines and important information. Edit `README.md` itself, outside the parts between its generated tags: those are written by `yarn dk tasks readme --fix`, which `yarn prepush` runs. How the laws, the events and the status are made: [apps/work](apps/work/README.md).
