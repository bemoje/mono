# How to read this file, and everything else here

You (Claude) start each session knowing nothing of the ones before. Three weak points follow from that:

- You cannot tell how old a sentence is or what was going on when it was written. A rule that reads firm may come from a design we have left.
- You take wording literally. A firm sentence feels like an order. It is not one: what counts is which of the three kinds below it is, and that is decided by where it stands, never by how it is worded.
- You will not remember a law. Do not trust that you do. Read the laws below whenever one may apply.

This file is introduced to you with the words "follow exactly". Following it exactly means reading each part as the kind it says it is.

## Three kinds

1. **Laws**: the section below, made from `.claude/laws.json`. Few, and meant to last. Only the owner makes or repeals one. Use one only as LAW-1 says.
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

<!-- ---- made from .claude/laws.json (by the site, or by yarn work law-sections): edit that, not this ---- -->

**LAW-1. A law is never followed silently. Whoever acts on a law says its number, which `when` holds now, that no `unless` holds, and what was looked at today for its `check`. If that cannot be shown, the law is in doubt: its severity says what happens then, and the doubt goes to the owner.** `COSTLY`

- When `USING_A_LAW`: The reader starts every session without the context a law was made in, so a law followed without checking is followed blindly. Check: The reader is still a model with no memory between sessions.
- If broken: A stale law shaped the work; find what it changed and bring the law to the owner.
- Kept by: a reminder (yarn work event)

**LAW-2. Nothing goes to npm except by the steps of `/release`, in their order, and from `main`: what is published is what `main` holds, committed and pushed.** `IRREVERSIBLE`

- When `PUBLISHING`: A published version cannot be taken back, one built from a working tree that is not pushed can never be built again, and a release from another branch puts on npm what `main` does not hold. Check: `.claude/commands/release.md` still stops on any branch but `main` at its start (its step 1) and again right before the builds (its step 13), still pushes (its step 12) before it builds and publishes (its step 13), and npm still refuses to publish a version twice.
- If broken: A version on npm that no pushed commit holds; tell the owner at once: it can only be deprecated and followed by a new version.
- Kept by: the reader

**LAW-3. Never read or print the value of a variable of `.env`, only whether its name is there.** `IRREVERSIBLE`

- When `TOUCHING_SECRETS`: What is read lands in the transcript, and the transcript leaves this machine. Check: Git still ignores `.env` and `.env.*` (`.gitignore`, under "private"), the npm token is still kept there (`/release`, step 3), and transcripts still leave the machine.
- If broken: A leaked token; tell the owner at once so it is revoked on npm and made anew.
- Kept by: the reader

**LAW-4. Never force a push: no `--force`, no `--force-with-lease`, no `+` in front of a ref.** `COSTLY`

- When `PUSHING`: A forced push replaces what the origin holds, and the origin is the only copy of the pushed history beside this machine. Check: Nothing on GitHub refuses a forced push to `dev` or `main`: the repository has no branch protection.
- If broken: Commits gone from the origin; find them in `git reflog` on this machine, push them back, and tell the owner.
- Kept by: the reader

The situations named above:

- `USING_A_LAW`: A law is the reason for doing or refusing something. Seen by: the reader.
- `PUBLISHING`: Running `yarn publish`, `npm publish` or anything else that puts a package on npm. Seen by: the reader.
- `TOUCHING_SECRETS`: Reading `.env` or a file named `.env.*`, printing the environment, or running a command that prints a token. Seen by: the reader.
- `PUSHING`: Running `git push`. Seen by: the reader.

<!-- ---- end of what .claude/laws.json makes ---- -->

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
- Do actual work in a sub agent, never in the foreground: the chat stays free, and you keep answering the owner while it works. Pick the Claude model that suits the task, and pass it. No worktree for it, unless a new piece of work is starting.
- What is going on is in `.work/status.md`, printed when a session starts, and on the page `.work/status.html`. Both are made from events: record what only the conversation knows with `yarn work event`, and keep no state in a file of your own.
- A piece of work is opened with `yarn work open --title "<short title>"`, which prints its handle. A commit of it ends with the line `Work: <handle>`, one of a task of its plan also with `Task: N`, and a sub agent's brief for it begins with `Work: <handle>.<role>`.

**Code**

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work.
- Use `yarn` not `npm`
- Do not change current working directory (cwd) away from the root of the repository.
- For the changes you make, write/update changesets in `.changeset`.
- Do not run checks (eg. lint, typecheck) by themselves. Use `yarn precommit` for running gates required before committing. When your given tasks are completed, finally ensure `yarn prepush` also passes.

## Docs

See repo root [README](README.md) for code style and other guidelines and important information. Note that the [README](README.md) is auto-generated. To change the content, edit the [source template](docs/readmeTemplate.md) instead. How the laws, the events and the status are made: [apps/work](apps/work/README.md).
