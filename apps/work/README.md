# @bemoje/work

How work is done in this repo with Claude Code. A session starts knowing nothing of the ones before, so what it must know is kept here: guidance of three kinds, pieces of work, and typed events, from which a text and a page are made. Private: it is not published.

```sh
yarn work --help
yarn work watch   # keeps .work/status.html current; open that file in a browser
```

Everything it writes is in `.work/` of the main checkout, which git ignores. From a worktree, a command or a hook writes there too.

## The three kinds of guidance

What binds is decided by where a sentence stands, never by how it is worded ([CLAUDE.md](/CLAUDE.md)).

| Kind | Where it stands | How it binds |
| --- | --- | --- |
| Law | `src/repo/lawBook.ts`, shown in `CLAUDE.md` between two marker lines | Few, and meant to last. Only the owner makes one. Used only as LAW-1 says |
| Current practice | The hand-written list in `CLAUDE.md`, and nowhere else | How we work now. Followed; the owner changes one with a word |
| Thought | Everything else: a doc, a plan, a comment, a note, an event | Weighed as context. Never by itself a reason to block or reshape work |

## Laws

A law is an entry of `LAW_BOOK`: its `number` (never reused), `law` (one sentence), `when` (the situations it holds in, each with its `reason` and a `check` that can be looked at today), `unless`, `severity`, `consequence`, `enforced` and `made`. A repealed law stays, with `repealed: { on, why }`.

| Severity       | A breach means      | When the law is in doubt                     |
| -------------- | ------------------- | -------------------------------------------- |
| `IRREVERSIBLE` | It cannot be undone | Keep to the law and ask the owner            |
| `COSTLY`       | Hours or money lost | Go by judgment, say so, record `law-doubted` |
| `UNTIDY`       | A mess to clean up  | The same                                     |

After a change to the book: `yarn work law-sections` rewrites the section of `CLAUDE.md`. A test (`src/tests/lawBook.test.ts`) fails on a stale section, and on a `LAW-<n>` in a tracked file that names a law that does not stand. A sub agent is given the laws when it starts.

## Pieces of work

A piece is a label on the branch at hand: no branch of its own, no pull request.

```
handle          w-7-laws                       the number, then the title's words
its folder      .work/2026-12-12-w-7-laws/     its papers; local only
a commit's line Work: w-7-laws                 and Task: N for a task of its plan
a brief's line  Work: w-7-laws.reviewer        the role is optional
```

A plan's tasks are its `### Task N: <title>` lines. A task is done when a commit of the piece ends with `Task: N`.

## Events

`.work/status.jsonl` holds one JSON object a line, appended under a lock. One table, `EVENT_FIELDS` (`src/events/workEvents.ts`), says each type's fields; `yarn work event <type> --help` shows them.

| Type | Means |
| --- | --- |
| `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported` | Recorded by hooks |
| `work-opened`, `work-closed` | Recorded by `yarn work open` and `close` |
| `awaiting-owner` | A question that is the owner's. It gets a number, `Q<n>` |
| `question-reworded` | A question said anew, keeping its number |
| `deferred` | Something put off, and until what |
| `blocked` | The work waits on something that is not the owner |
| `found` | Something outside the work at hand to look at |
| `law-proposal`, `law-doubted`, `law-broken` | About a law |
| `settled` | One of the above is over |
| `decision`, `order-set`, `note` | What was decided, the order of what remains, a fact no file holds |

An event of a piece closed over a week ago is dropped, and so is a settled thing with no piece after a week.

## Asking the owner

A question is recorded, which gives it its number, and written in the chat as `Q<n>` with the pick first. The owner answers whenever they like with a line that begins `Q<n>`: a hook settles the question with the answer and tells Claude. An answer that ends in a question mark asks back, and settles nothing.

## Agents

A hook records each sub agent when it is dispatched and when it reports (the first 500 characters of its last message). A brief whose first line is `Work: <handle>.<role>` ties the agent to that piece. While an agent works, a hook around its tool calls notes what it is doing, and in a worktree of its own which files it changed: of a shell command only its description, never the command.

## The two views

Both are made from one gathering (`src/status/statusGather.ts`) by every command and hook.

- `.work/status.md`: what comes next, laws in doubt, what waits on the owner, the pieces of work, what is blocked and found. Under 7,500 characters; printed when a session starts.
- `.work/status.html`: the page, opened from disk. Tabs: Now, Waiting on you, Decisions, Laws, Timeline. An option of a question is a button that copies the answer for the chat. The page takes new rows when they change, without loading again. Vue and Vuetify are loaded from `node_modules`, nothing from the net.

## What needs attention

A short list for Claude, printed on stderr by each command and when a session starts: a commit of a piece with a plan and no `Task:` line, a piece whose tasks are all done, an agent that reported with nothing after it, a paper that cites a law that does not stand. The owner's page shows none of it.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json), each `node --import tsx apps/work/src/hook.ts <name>`. A hook never fails: whatever goes wrong, it prints nothing and ends with exit code 0, also where `node_modules` is not installed.

| Hook | Name | Does |
| --- | --- | --- |
| `SessionStart` | `session-start` | Prints the status |
| `UserPromptSubmit` | `user-prompt-submit` | Settles the questions the owner answers |
| `SubagentStart` | `agent-started` | Gives the sub agent the laws |
| `PreToolUse`, `PostToolUse` on `Agent` | `agent-dispatched`, `agent-joined` | Record the agent |
| `SubagentStop` | `agent-reported` | Records its report |
| around a sub agent's tool calls | `agent-tool-call` | Notes what it is doing |
