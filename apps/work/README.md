# @bemoje/work

How work is done in this repo with Claude Code: pieces of work, typed events, the laws, and a site where the owner reads and answers. Private: not published. What Claude is told of it is in [CLAUDE.md](CLAUDE.md).

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
```

## Commands

- `open --title "..."` opens a piece, writes its plan with the head to fill in, and prints its names. `--claude-review` and `--owner-review` give it those steps; `--tasks` names which of the plan's tasks are its own.
- `close` closes it once it is ready to close; `--given-up` closes it whatever its stage.
- `find [word]` prints the open pieces, or those a word names. `file --name <name>` prints the path of a new paper in a piece's folder.
- `event <type>` records an event by hand, an option for each of its fields.
- `gate-passed <gate>` is run by the gate scripts of the root `package.json`. `views` writes the status file again. `serve` runs the site. `laws` writes `.claude/laws.md`.

## State

In the main checkout, which a worktree reaches too; git ignores `.work/`.

- `.work/work.db`, SQLite, opened only by `src/database/` (one file a table): the events, never changed. Writing the status deletes those over for more than a week (`src/events/eventRetention.ts`); what is open stays.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`, and after every command, hook and write).
- `.work/<date>-<handle>/`: a piece's folder, moved to `.work/.done/` when the piece closes. Its papers are found in either place.

## Events

`EVENT_FIELDS` in `src/events/eventFields.ts` is the one table of their types and fields, and every write is checked by it.

- Sessions and sub agents, recorded by the hooks: `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported`.
- Pieces: `work-opened`, `work-closed`, `task-done`, `commit-placed`, and `gate-passed` of a gate.
- The owner's: `awaiting-owner` (a question, numbered `Q<n>`), `question-reworded`, `deferred`, `settled`, `decision`, `order-set`.
- Laws: `law-proposal`, `law-doubted`, `law-broken`. The rest: `blocked`, `found`, `note`.

## Pieces of work

A piece is a label on the branch at hand. Its names (`src/pieces/pieceNames.ts`):

- the handle `w-7-laws`, and its folder `.work/2026-12-12-w-7-laws/`;
- a commit of it ends with `Work: w-7-laws`, and `Task: N`, `Task: review` or `Task: tests` for its step. A step is also done by a `task-done` event; a commit with no `Task:` line gets its task, or none, by `commit-placed`;
- a sub agent's brief begins with `Work: w-7-laws.<role>`. While the agent is at work, a role `task-2` or `tasks-1-3` shows those tasks at work.

### Its definition

The head of its plan (`src/pieces/pieceDefinition.ts`). A review line that is not there is no.

```md
- Claude review: yes
- Owner review: yes

### Task 1: <title> (<model>)

### Task 2: <title> (<model>, split: model)
```

### Its stage

Computed from the definition, the commits and the events, and kept nowhere (`src/pieces/pieceStage.ts`): the first that is not done of the owner's yes to a plan of more than three tasks, each task, the Claude review, the owner review, the tests, then ready to close. The tests are done by their commit or `task-done` and a `yarn prepush` or `yarn prepublish` that passed after the stage before them ended. `yarn work` asks the owner's yes and the owner review itself, as questions; an answer that begins with "yes" approves. A plan whose head cannot be read leaves the piece with no definition.

### The four stops

Each fails open: on its own error it lets the call through.

1. On `Agent`: a brief whose role is a step (`task-N`, `review`, `tests`) is refused unless the piece is at that step, a task also unless on its plan's model; a role of several tasks is refused (`src/pieces/stepOrder.ts`).
2. On `Bash` and `PowerShell`: a check of the gate run by itself (ESLint, the typecheck, Prettier, knip, `yarn fix-all`, a task of `yarn dk` but the tests) is refused (`src/hooks/shellCommand.ts`).
3. The task `todo-tests` of `yarn prepush` and `yarn prepublish` fails while a test is `it.todo`.
4. `yarn work close` refuses a piece that is not ready to close.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json) as `apps/work/src/hook.ts <name>`. None fails the session: an error goes to stderr.

- `session-start` records the session, writes the status and prints it, with what needs the lead's attention.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the site. `/q` asks for the same.
- `agent-dispatched` is the first stop, and records the dispatch; `agent-joined` the agent's ID and brief; `agent-reported` its report; `agent-started` gives it the laws; `agent-tool-call` records what it is doing and the files it changes.
- `shell-command` is the second stop.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## The site

`yarn work serve` runs Vite's dev server with the API as a plugin: a Vue 3 page in `site/` at `/`, no build step, a narrow layout below 900 px.

- Places: Inbox (what needs the owner, the pieces), Activity, Laws, and a page for each piece (`#/w-12`). Search or do (Ctrl+K) goes anywhere, finds words in papers, records, opens a piece.
- `?` shows the keys sheet, drawn from `site/src/utils/keyTable.ts`. To start: Ctrl+Enter is the only key that sends; `g i`, `g a`, `g l` go to Inbox, Activity, Laws; Shift+Alt+Home clears filters and selection.

### API

A body is JSON, 1 MB at most.

- `GET /api/site` is all the site shows. `/api/paper?path=` and `/api/agent?id=` give a paper's text and a sub agent's brief and report. `/api/find?q=` finds plain text (2 to 200 characters) in papers and changed files' paths: 30 hits at most. `/api/changes` is an event stream.
- `POST /api/answer`, `/api/events` (`decision`, `note`, `deferred`, `blocked`, `found`, `order-set`, `settled`), `/api/work/open`, `/api/work/close`, `/api/laws/new`, `/change`, `/repeal`, `/situation`.
- A refusal is a 400 `{ error }`; a thing settled already (a question answered, a piece closed, a law repealed) is a 409 `{ error, settled: { at, by, how, answer? } }`.

### Security

What it records goes into Claude's context, so (`src/server/guard.ts`, `siteServer.ts`):

- It listens on `127.0.0.1` only, and on no other port when its own is busy.
- A request needs a `Host` of `127.0.0.1:<port>` or `localhost:<port>` and, when sent, an `Origin` that is the page. The API also needs the run's token in `x-work-token`, given only to the served page.
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'nonce-<run>'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`.
- One rule (`src/pieces/paperJudging.ts`) decides what is listed and served. A path outside the repository, in `.git`, `.env` or `.env.*`, under `.work/` but outside its piece's folder, else ignored by git, or behind a link is named nowhere; a paper too large (256 KB) or not text is listed, its text not given.
- Every write passes the typed checks: `EVENT_FIELDS` for an event, the law book's own for a law.

## Tests

`src/tests`: short unit tests of logic, one quick test per endpoint. `yarn test apps/work/src/tests/<file>` runs one file.
