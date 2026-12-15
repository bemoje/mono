# @bemoje/work

How work is done in this repo with Claude Code: pieces of work, typed events, the laws, and a site where the owner reads and answers. Private: not published. What Claude is told of it is in [CLAUDE.md](CLAUDE.md).

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
```

## Concepts

Claude starts each session with no memory of the ones before, so what is going on is kept outside it, in `.work/` of the main checkout, by `yarn work`.

- **Piece of work**: one thing to be done, opened with a short title. Its [names](#pieces-of-work) tie each commit, sub agent and paper to what it was for.
- **Paper**: a design, spec, plan, handoff or note of a piece, a file in its folder. The head of its plan is the piece's [definition](#its-definition): its tasks, each on a model, and whether it has a Claude review and an owner review.
- **Step**: a task, the Claude review, the owner review or the tests, in that order, as far as the definition has them.
- **Stage**: the first step of a piece not done, [computed each time](#its-stage) and kept nowhere. [The stops](#the-stops) refuse what is out of order, and say what the piece owes next.
- **Event**: a typed record, never changed once written. It outlives the session; the status and the site are made from the events.
- **Status**: `.work/status.md`, printed when a session starts, and the site (`yarn work serve`), where the owner reads, answers and records.
- **Question**: a matter that is the owner's, recorded with a number `Q<n>`, so it waits, not lost, until the owner answers in the chat or on the site.

## Commands

- `open --title "..."` opens a piece, writes its plan with the head to fill in, and prints its names. `--claude-review` and `--owner-review` give it those steps; `--tasks` names which of the plan's tasks are its own.
- `close` closes it once it is ready to close; `--given-up` closes it whatever its stage.
- `find [word]` prints the open pieces, or those a word names. `file --name <name>` prints the path of a new paper in a piece's folder.
- `event <type>` records an event by hand, an option for each of its fields.
- `gate-passed <gate>` is run by the gate scripts of the root `package.json`. `views` writes the status file again. `serve` runs the site. `laws` writes `.claude/laws.md`.

## State

In the main checkout, which a worktree reaches too; git ignores `.work/`.

- `.work/work.db`, SQLite: the events, never changed. Writing the status deletes those over for more than a week; what is open stays. A row of a type the code does not know is skipped when reading and never deleted.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`, and after every command, hook and write).
- `.work/<date>-<handle>/`: a piece's folder, moved to `.work/.done/` when the piece closes. Its papers are found in either place. It holds the log of each gate run for it, `gate-<role>.log`; `yarn gateLog` follows the newest live.

## Events

Their types and fields are one table, and every write is checked by it.

- Sessions and sub agents, recorded by the hooks: `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported`. An agent is at work until its `agent-reported`. One with none and no sign of life (a tool call, else its join) for 30 minutes ended without a report: the lead is told to record its `agent-reported`.
- Pieces: `work-opened`, `work-closed`, `task-done`, `commit-placed`, and `gate-passed` of a gate.
- The owner's: `awaiting-owner` (a question, numbered `Q<n>`), `question-reworded`, `deferred`, `settled`, `decision`.
- Laws: `law-proposal`, `law-doubted`, `law-broken`. The rest: `blocked`, `found`, `note`.

## Pieces of work

A piece is a label on the branch at hand. Its names:

- the handle `w-7-laws`, and its folder `.work/2026-12-12-w-7-laws/`;
- a commit of it ends with `Work: w-7-laws`, and `Task: N`, `Task: review` or `Task: tests` for its step. A step is also done by a `task-done` event; a commit with no `Task:` line gets its task, or none, by `commit-placed`;
- a sub agent's brief begins with `Work: w-7-laws.<role>`. While the agent is at work, a role `task-2` or `tasks-1-3` shows those tasks at work.

### Its definition

The head of its plan. A review line that is not there is no. From the second task on, a task says why it is one of its own: `split: model` or `split: scope`.

```md
- Claude review: yes
- Owner review: yes

### Task 1: <title> (<model>)

### Task 2: <title> (<model>, split: model)
```

### Its stage

Computed from the definition, the commits and the events, and kept nowhere: the first that is not done of the owner's yes to a plan of more than three tasks, each task, the Claude review, the owner review, the tests, then ready to close. The tests are done by their commit or `task-done` and a `yarn prepush` or `yarn prepublish` that passed after the stage before them ended. `yarn work` asks the owner's yes and the owner review itself, as questions; an answer that begins with "yes" approves. A plan whose head cannot be read leaves the piece with no definition.

### The stops

Each fails open: on its own error it lets the call through.

1. On `Agent`: a brief whose role is a step (`task-N`, `review`, `tests`) is refused unless the piece is at that step, a task also unless on its plan's model; a role of several tasks is refused.
2. On `Bash` and `PowerShell`: a check of the gate run by itself (ESLint, the typecheck, Prettier, knip, a task of `yarn dk` but the tests) is refused.
3. The task `todo-tests` of `yarn prepush` and `yarn prepublish` fails while a test is `it.todo`.
4. `yarn work close` refuses a piece that is not ready to close.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json). None fails the session: an error goes to stderr.

- `session-start` records the session, writes the status and prints it, with what needs the lead's attention.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the site. `/q` asks for the same.
- `agent-dispatched` is the first stop, and records the dispatch; `agent-joined` the agent's ID and brief; `agent-reported` its report; `agent-started` gives it the laws; `agent-tool-call` records what it is doing and the files it changes.
- `shell-command` is the second stop.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## The site

`yarn work serve` runs the site: a Vue 3 page and its API on Vite's dev server, with no build step, and a narrow layout for a small window. `yarn startWorkApp` opens it in the browser too, and starts the server again when its code changes.

- Places: Inbox (what needs the owner, the pieces, what is left open: put off, blocked, found, each done or dropped there), Activity, Laws, and a page for each piece (`#/w-12`). Search or do (Ctrl+K) goes anywhere, finds words in papers, records, opens a piece.
- `?` shows the keys sheet. To start: Ctrl+Enter is the only key that sends; `g i`, `g a`, `g l` go to Inbox, Activity, Laws; Shift+Alt+Home clears filters and selection.

### Security

What it records goes into Claude's context, so:

- It listens on `127.0.0.1` only, and on no other port when its own is busy.
- A request needs a `Host` of `127.0.0.1:<port>` or `localhost:<port>` and, when sent, an `Origin` that is the page. The API also needs the run's token, given only to the served page.
- Its Content-Security-Policy lets the page load nothing but its own, send no form, and be framed by no page.
- One rule decides what is listed and served. A path outside the repository, in `.git`, `.env` or `.env.*`, under `.work/` but outside its piece's folder, else ignored by git, or behind a link is named nowhere; a paper too large or not text is listed, its text not given.
- Every write is checked: an event by the fields of its type, a law by the law book's own checks.

## Tests

Short unit tests of the logic, and one quick test for each endpoint of the site's API.
