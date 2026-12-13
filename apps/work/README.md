# @bemoje/work

How work is done in this repo with Claude Code: pieces of work, typed events, the laws, and a console where the owner reads and answers. Private: not published.

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the console, http://127.0.0.1:5917 (--port for another)
```

## State

In the main checkout, which a worktree reaches too; git ignores `.work/`.

- `.work/work.db`, SQLite, opened only by `src/database/` (one file a table): the events, append-only; `EVENT_FIELDS` in `src/events/eventFields.ts` is the one table of their types and fields.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`, and after every command, hook and write).
- `.work/<date>-<handle>/`: a piece's folder, moved to `.work/.done/` when the piece closes. Its papers are found in either place.

## Pieces of work

A piece is a label on the branch at hand. `yarn work open --title "..."` prints its names; `find`, `file` (a new paper's path), `close` and `event <type>` are the other commands.

- A commit of it ends with `Work: w-7-laws`, and `Task: N` for a task of its plan (`### Task N: <title>`). A task is also done by a `task-done` event; a commit with no `Task:` line gets its task, or none, by `commit-placed`.
- A sub agent's brief begins with `Work: w-7-laws.reviewer`; the role is optional. While the agent is at work, a role `task-2` or `tasks-1-3` shows those tasks at work, not done.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json) as `apps/work/src/hook.ts <name>`; none fails the session.

- `session-start` prints the status and what needs the lead's attention.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the console. `/q` asks for the same.
- `agent-*` give sub agents the laws and record their briefs, work and reports.

## The console

`yarn work serve` runs Vite's dev server with the API as a plugin: a Vue 3 page in `site/` at `/`, no build step, a narrow layout below 900 px.

- Places: Inbox (what needs the owner, the pieces), Activity, Laws, and a page for each piece (`#/w-12`). Search or do (Ctrl+K) goes anywhere, finds words in papers, records, opens a piece.
- `?` shows the keys sheet, drawn from `site/src/utils/keyTable.ts`. To start: Ctrl+Enter is the only key that sends; `g i`, `g a`, `g l` go to Inbox, Activity, Laws; Shift+Alt+Home clears filters and selection.

### API

A body is JSON, 1 MB at most.

- `GET /api/site` is all the console shows. `/api/paper?path=` and `/api/agent?id=` give a paper's text and a sub agent's brief and report. `/api/find?q=` finds plain text (2 to 200 characters) in papers and changed files' paths: 30 hits at most. `/api/changes` is an event stream.
- `POST /api/answer`, `/api/events` (`decision`, `note`, `deferred`, `blocked`, `found`, `order-set`, `settled`), `/api/work/open`, `/api/work/close`, `/api/laws/new`, `/change`, `/repeal`, `/situation`.
- A refusal is a 400 `{ error }`; a thing settled already (a question answered, a piece closed, a law repealed) is a 409 `{ error, settled: { at, by, how, answer? } }`.

### Security

What it records goes into Claude's context, so (`src/server/guard.ts`, `siteServer.ts`):

- It listens on `127.0.0.1` only, and on no other port when its own is busy.
- A request needs a `Host` of `127.0.0.1:<port>` or `localhost:<port>` and, when sent, an `Origin` that is the page. The API also needs the run's token in `x-work-token`, given only to the served page.
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'nonce-<run>'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`.
- One rule (`src/pieces/paperJudging.ts`) decides what is listed and served. A path outside the repository, in `.git`, `.env` or `.env.*`, under `.work/` but outside its piece's folder, else ignored by git, or behind a link is named nowhere; a paper too large (256 KB) or not text is listed, its text not given.
- Every write passes the typed checks: `EVENT_FIELDS` for an event, the law book's own for a law.

Tests (`src/tests`): short unit tests of logic, one quick test per endpoint.
