## Owner's Instructions (changed only when the owner asks)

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
- A bug or presumably unintended behaviour you see is fixed, in the work at hand or in a task of its own; ask only when what is intended is the owner's to decide.
- Do not stop to ask when you actually can move on: make a safe and reversible decision on your own and continue. Stop only if you cannot continue without Owner, e.g. something must be installed outside the project, or a step requires Owner's login or click.
- A question or a decision that is the owner's is always a `Q<n>` ([Questions](#works-and-tasks)), stated clearly and highlighted, with your pick first and a one-line reason. A concern is never handed to the owner to keep open: decide it and fix it, and ask only when the decision is the owner's.
- A choice prompt the owner closes ends your turn: before you show one, finish whatever does not depend on the answer. Closed with no pick, they have seen it and want to read or look around: you do not ask again, you stop, and the answer comes in the chat.
- While the owner is brainstorming or still talking something through, everything talked about is one thing until the owner says it is done: no splitting it into parts, no plans for parts of it, no proposing or recommending to start building, however ready it looks. Keep the design current and wait. When the owner says it is done, split it.

### Writing

- Everything follows the principles from `Robert C. Martin`'s `Clean Code`. Above all: function names shorter the wider the scope, variable names longer the wider the scope, one level of abstraction per function, names that say intent, few layers between a caller and the work. The rules follow in full: /clean-code
- Write a quarter of what you first would, everywhere: replies, comments, TSDoc, changesets, docs. Main points, no repetition. Add no file, section that was not asked for, and cut before you add. Never inline-comment code unless really needed to understand the code.
- A `CLAUDE.md` holds only what an LLM needs, and links to a README in place of repeating it ([what a README holds](README.md#readme-files)).
- Never the em dash character (U+2014) in any text; use a hyphen.
- Never the word `folder`, in prose or in a name, unless it is another program's own word.

### The work

- **When planning or implementing → zoom out to the whole repo first**: is there an existing tool/library/pattern that fits? Would a fundamentally different overall approach beat the local change requested? Flag rabbit holes/tech debt and propose the better path rather than silently building a worse one.
- A rule about code is an ESLint rule in `dev/eslint`. A devkit gate command is only for what ESLint cannot see: more than one file at once, or files it does not read.
- Build the best and most secure solution, and fix what is already built when it is not that. Time and tokens are not an argument for a shortcut.
- Never defer anything or leave it open: decide, and fix all of it. Only the owner defers, by saying so. While we design, write a spec or just talk, you may advise a deferral; a spec, a plan and a task never hold one, and what is built leaves nothing open.
- An edit the owner makes in the tree, committed or not, is always the owner's suggestion for the work at hand. Take it in silently: build on it, never revert it, and commit it with the work it belongs to. Speak only when you have a question or a worry about it. A change that neither you nor a sub agent of yours made is the owner's.
- Do not change current working directory (cwd) away from the root of the repository.
- A change to a published workspace gets a changeset or a `seen`, as [/commit](.claude/commands/commit.md) says.
- Tests are written only to the [scope](README.md#test-scope), in a build, a task and a tests subtask alike: what it leaves out gets no test.
- Look a thing up first in the README's [quick reference](README.md#quick-reference).

### Sub agents and worktrees

- When you hand something to a sub agent, do it in the same turn, say in one line what it does, and end your turn: the chat is blocked while your turn runs. Relay its result when it reports. A lookup that takes more than one look goes to a sub agent too.
  - Pass `model` on every one, the cheapest that does the task well: `haiku` for a lookup or a mechanical edit, `sonnet` for ordinary code, `opus` for design, a hard bug or anything about security. A fork only when it needs what this conversation holds.
  - A work runs in its own worktree ([/work](.claude/commands/work.md) gives the git commands); everything else runs on `dev` as it stands. A work or a task that uses a worktree gets a pull request from its branch into `dev`: a draft from its first pushed commit, marked ready for review when `yarn prepush` passes on the branch, and then merged by you; one with an `owner-review` subtask is merged by the owner, never by you. A worktree that a sub agent makes for itself gets none. Once it is merged, pull `dev`, push it when the origin lacks commits of it, and with the worktree clean remove the worktree and its branch without asking: with `git worktree remove` and `git branch -d`, neither forced, so they refuse when something is not merged or not clean. This replaces the worktree rule of the global `CLAUDE.md`.

---

## Laws

You will not remember a law: read them here whenever one may apply, and use one only as LAW-1 says.

@.claude/laws.md

## Works and tasks

A change to files git holds is a [task or a work](dev/work/README.md#concepts), made with `yarn work`: [/task](.claude/commands/task.md) and [/work](.claude/commands/work.md) say how. The lead makes it itself, with no task or work, only when the owner types [/do](.claude/commands/do.md). Whichever it is, the lead ends with a push ([/push](.claude/commands/push.md)). When none of them was typed, the lead decides between a task and a work:

- **A task** when one sub agent can do it in one commit and nothing in it is the owner's to decide: it is done right away, but not while the owner is still talking the thing through. **A work** otherwise: it starts with its spec, written by the owner and the lead together in the conversation.
- **Neither**: conversation, and an edit to a spec, design or plan or to a file git does not hold. The lead does it, and so what `/commit`, `/push` and `/release` write themselves: changesets, what a gate rewrote, version bumps, the alert fixes of `/release`.
- **Papers**: every design, spec, plan and handoff is in the directory of its work (`yarn work file --name <name>.md --work <work>` gives the path; a spec not yet opened is made by `yarn work spec`), and nowhere else: not `docs/`, not `.claude/plans/`, whatever a skill or a tool writes to by default. A plan approved in plan mode goes into the spec before the work is opened; the `plan.md` of a work is only the one `/work` step 6 writes. A spec and a plan open with a table of contents above the title: a nested list of links to every heading, the title first. A paper that changes is rewritten to say what holds now: no remark that it changed, no list of what was decided or asked, no history.
- **Names**: a commit and the brief of each sub agent of a work or a task carry [its names](dev/work/README.md#names).
- **Questions**: every question or decision that is the owner's is recorded as a [question](dev/work/README.md#concepts) (`yarn work event awaiting-owner`), and is written in your message as `Q<n>`. None is asked only in the chat: not the yes to a spec, not what a command says to ask, not one asked while something is still talked through. The yes to a spec or a design is asked once: when the owner answers with changes, a conversation has started, so change the paper and answer in the chat, and do not ask for the yes again until the owner gives it; ask again, as a `Q<n>`, only when the owner seems to have forgotten it. A thing only the owner can do is one of kind `action`. A question is always asked in a choice prompt in the chat that holds it, also when others wait: its text, and all its own options, of which a question has four at most (the label what the owner types, the description what it means, the recommended first and marked). Closed with no pick, the question stays open, in the chat and on the site, and nothing is recorded; an answer on the site reaches you with the owner's next message or [/q](.claude/commands/q.md). `yarn work event awaiting-owner` prints what goes in the prompt and how to record the answer. No prompt while a spec or a design is still talked through with the owner. A sub agent that records a question passes those lines on in its report.
- **Events**: record what only the conversation knows with `yarn work event`; the [status](dev/work/README.md#concepts) is made from them. Keep no state in a file of your own, and do not record what is running or the state of git: the hooks and git know.
- **Left open**: nothing is left open by you. Only the owner puts something off, and their "later" is a `deferred` event. A work or a task that is to wait is held with `yarn work hold`, and a thing to do later that has no spec yet is queued with `yarn work queue`. What you or a sub agent find that the work at hand does not cover is fixed in it or in a task of its own, and goes to the owner as a question only when the decision is theirs. When the status printed at the start of a session says that something left open (`deferred`, `blocked`, `found`) is old, check each against the repo and settle what is over (`yarn work event settled --event <id>`).

## Gates

- The gates ([what each runs](README.md#gates)): `yarn precommit` before a commit. `yarn prepush` before a git push (replaces precommit; [/push](.claude/commands/push.md)). The branch of a pull request is pushed after `precommit` alone; `prepush` passes on it before it is ready for review. `yarn prepublish` only in `/release`.
- When a gate fails, read what it wrote; do not run the gate again to see the error.
- A gate run writes its whole output to a log in the directory of the work or task it is run for, the same file for a role every time (`lead`, or the sub agent's role): `set -o pipefail; yarn precommit --no-color 2>&1 | tee <main checkout>/.work/<its directory>/gate-<role>.log | tail -15`. With no work or task: the scratchpad. Never a directory under `.work/` that is not a work or a task. `yarn work gate-log` follows the newest log live.
