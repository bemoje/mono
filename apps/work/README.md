# @bemoje/work

How work is done in this repo with Claude Code: works, typed events, the laws, and a site where the owner reads and answers. Private: not published. What Claude is told of it is in [CLAUDE.md](/CLAUDE.md).

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
```

## Concepts

Claude starts each session with no memory of the ones before, so what is going on is kept outside it, in `.work/` of the main checkout, by `yarn work`.

- **Work**: one thing to be done, opened with a short title. Its [names](#works) tie each commit, sub agent and paper to what it was for.
- **Paper**: a design, spec, plan, handoff or note of a work, a file in its folder. The head of its plan is the work's [definition](#its-definition): its subtasks, each on a model, and whether it has a Claude review and an owner review.
- **Subtask**: a numbered subtask, the Claude review, the owner review or the tests, in that order, as far as the definition has them.
- **Stage**: the first subtask of a work not done, [computed each time](#its-stage) and kept nowhere. [The stops](#the-stops) refuse what is out of order, and say what the work owes next.
- **Event**: a typed record, never changed once written. It outlives the session; the status and the site are made from the events.
- **Status**: `.work/status.md`, printed when a session starts, and the site (`yarn work serve`), where the owner reads, answers and records.
- **Question**: a matter that is the owner's, recorded with a number `Q<n>`, so it waits, not lost, until the owner answers in the chat or on the site.

## Commands

- `open --title "..."` opens a work, writes its plan with the head to fill in, and prints its names. `--claude-review` and `--owner-review` give it those subtasks; `--tasks` names which of the plan's subtasks are its own.
- `close` closes it once it is ready to close; `--given-up` closes it whatever its stage.
- `find [word]` prints the open works, or those a word names. `file --name <name>` prints the path of a new paper in a work's folder.
- `event <type>` records an event by hand, an option for each of its fields.
- `gate-passed <gate>` is run by the gate scripts of the root `package.json`. `views` writes the status file again. `serve` runs the site. `laws` writes `.claude/laws.md`.

## State

In the main checkout, which a worktree reaches too; git ignores `.work/`.

- `.work/work.db`, SQLite: the events, never changed.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`).
- `.work/<date>-<handle>/`: a work's folder, moved to `.work/.done/` when the work closes. It holds the log of each gate run for it, `gate-<role>.log`; `yarn gateLog` follows the newest live.

## Events

Their types and fields are one table, and every write is checked by it.

- Sessions and sub agents, recorded by the hooks: `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported`. An agent that stops with no report is noticed, and the lead records its `agent-reported`.
- Works: `work-opened`, `work-closed`, `task-done`, `commit-placed`, and `gate-passed` of a gate.
- The owner's: `awaiting-owner` (a question, numbered `Q<n>`), `question-reworded`, `deferred`, `settled`, `decision`.
- Laws: `law-proposal`, `law-doubted`, `law-broken`. The rest: `blocked`, `found`, `note`.

## Works

A work is a label on the branch at hand. Its names:

- the handle `w-7-laws`, and its folder `.work/2026-12-12-w-7-laws/`;
- a commit of it ends with `Work: w-7-laws`, and `Task: N`, `Task: review` or `Task: tests` for its subtask. A subtask is also done by a `task-done` event; a commit with no `Task:` line gets its subtask, or none, by `commit-placed`;
- a sub agent's brief begins with `Work: w-7-laws.<role>`. While the agent is running, a role `task-2` or `tasks-1-3` shows those subtasks running.

### Its definition

The head of its plan. A review line that is not there is no. From the second subtask on, a subtask says why it is one of its own: `split: model` or `split: scope`.

```md
- Claude review: yes
- Owner review: yes

### Task 1: <title> (<model>)

### Task 2: <title> (<model>, split: model)
```

### Its stage

Computed from the definition, the commits and the events, and kept nowhere: the first that is not done of the owner's yes to a plan of more than three subtasks, each subtask, the Claude review, the owner review, the tests, then ready to close. The tests also need a `yarn prepush` or `yarn prepublish` that passed after the subtask before them. `yarn work` asks the owner's yes and the owner review itself, as questions.

### The stops

Each fails open: on its own error it lets the call through.

1. On `Agent`: a brief whose role is a subtask (`task-N`, `review`, `tests`) is refused unless the work is at that subtask, a numbered one also unless on its plan's model; a role of several subtasks is refused.
2. On `Bash` and `PowerShell`: a check of the gate run by itself (ESLint, the typecheck, Prettier, knip, or a check command of `yarn dk`, also one in `yarn dk run`) is refused. The tests of a change run in the gates, and one test file with `yarn vitest run <file> --reporter=agent`.
3. `yarn dk todo-tests`, which `yarn prepush` and `yarn prepublish` run, fails while a test is `it.todo`.
4. `yarn work close` refuses a work that is not ready to close.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json). None fails the session: an error goes to stderr.

- `session-start` writes the status and prints it, with what needs the lead's attention.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the site. `/q` asks for the same.
- `agent-dispatched` is the first stop; `agent-joined`, `agent-reported`, `agent-started` and `agent-tool-call` record what an agent is and does.
- `shell-command` is the second stop.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## The site

`yarn work serve` runs the site, a Vue 3 page and its API: Inbox (what needs the owner), Activity, Laws, and a page for each work. `?` shows the keys. `yarn dk start-work-app` opens it in the browser too, and the root script `yarn startWorkApp` also restarts the server when its code changes.

### Security

What it records goes into Claude's context, so it listens on `127.0.0.1` only, checks the `Host` and `Origin` of a request and the run's token, lets the page load nothing but its own, serves only what the repository and git allow (never `.env`, `.git` or another work's folder), and checks every write by its type.

## Tests

Short unit tests of the logic, and one quick test for each endpoint of the site's API.
