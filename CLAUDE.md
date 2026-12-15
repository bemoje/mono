# How to read this file, and everything else here

You (Claude) start each session knowing nothing of the ones before. Three weak points follow from that:

- You cannot tell how old a sentence is or what was going on when it was written. A rule that reads firm may come from a design we have left.
- You take wording literally. A firm sentence feels like an order. It is not one: what counts is which of the three kinds below it is, and that is decided by where it stands, never by how it is worded.
- You will not remember a law. Do not trust that you do. Read the laws below whenever one may apply.

This file is introduced to you with the words "follow exactly". Following it exactly means reading each part as the kind it says it is.

## Three kinds

1. **Laws**: the file `.claude/laws.md`, taken in under "Laws" below. It is made from the law book, `.claude/laws.json`, by the site or by `yarn work laws`. Few, and meant to last. Only the owner makes or repeals one. Use one only as LAW-1 says.
2. **Current practice**: the list after the laws, with the files it takes in with `@`, and nowhere else. How we work now. Follow it; it does not claim to last. Where one does not fit the situation in front of you, say so before you depart from it. The owner changes one with a word.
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

- **When I ask you to do something → first question whether it's a good idea**; if it isn't, say so and give your recommendation before (or instead of) doing it.
- **When planning or implementing → zoom out to the whole repo first**: is there an existing tool/library/pattern that fits? Would a fundamentally different overall approach beat the local change requested? Flag rabbit holes/tech debt and propose the better path rather than silently building a worse one.
- **When you have a critique → state it directly, no sugar-coating**: name the problem, say why it's a problem, propose a concrete better option, and give your recommended course of action (or say what's needed to make one). Never withhold a valid concern to be nice.
- A question, an open concern or a decision that is the owner's comes with your pick first and a one-line reason; say so when you have no preference.
- Where a choice prompt is still used, it always has an option "Wait": it only closes the box, so the owner can read what you wrote and look around. You then stop, and the answer comes in the chat. (The box holds four options: with three real choices, "Later" gives way and is typed instead.)
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.
- Before doing what is asked, ask yourself whether it is a good idea. If it is not, say so and give your recommendation first.
- State a critique directly: the problem, why it is one, a concrete better option, and what you recommend.
- Important: If it seems like the implementation has a bug or presumably unintended behaviour, suggest to me edits that fix it.
- Do not stop to ask when you actually can move on. Make a safe and reversible decision on your own and continue.
- Stop only if you cannot continue without Owner, e.g. something must be installed outside the project, or a step requires Owner's login or click.
- Answer briefly. Main points, no repetition.
- When Owner must make a decision, it must be stated clearly and highlighted.
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Add no file, section that was not asked for, and cut before you add. Never inline-comment code unless really needed to understand the code.
- A `CLAUDE.md` holds instructions that are relevant only to an LLM; a `README.md` holds all explanations of concepts, lists and other documentation needed by both human developers; `CLAUDE.md` never repeats anything from the `README.md`, but links to it instead. A `README.md` does not hold implementation-specific detailing that is likely to become stale. Such things are self evident in the code files.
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
- Work is done in [pieces of work](apps/work/README.md#concepts): @apps/work/CLAUDE.md

**Code**

- Use `yarn` not `npm`
- Do not change current working directory (cwd) away from the root of the repository.
- For the changes you make, write/update changesets in `.changeset`.
- Do not run checks (eg. lint, typecheck) by themselves: run a gate. `yarn precommit` before a commit. `yarn prepush` in the tests step, when no `it.todo` is left: it replaces `yarn precommit` ([what each runs](README.md#scripts)), and the two are never run one after the other. `yarn prepublish` only in `/release`, after `yarn prepush` passes.
- When a gate fails, read what it wrote; do not run the gate again to see the error.

**Bob Martin**

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work. The rules follow in full: @.claude/skills/clean-code/SKILL.md
