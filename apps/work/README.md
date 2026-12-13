# @bemoje/work

How work is done in this repo with Claude Code. A session starts knowing nothing of the ones before, so what it must know is kept here: pieces of work, typed events, the laws, and a site where the owner reads and answers. Private: it is not published.

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
```

## State

All of it is in the main checkout, which a worktree reaches too. Git ignores `.work/`.

- `.work/work.db`, SQLite (`node:sqlite`): `events` (append-only, one JSON row each; `EVENT_FIELDS` in `src/events/workEvents.ts` says every type's fields), `counters` (the numbers of pieces and of `Q<n>`), `live` (what sub agents are doing), `told` (what each session has been told of the owner's doings), `agent_texts` (each sub agent's brief and whole report, as long as its `live` row). Nothing is kept in a file of its own.
- `.work/status.md`: the text a session gets at its start, made from the events by every command, hook and write of the site; `yarn work views` makes it again.
- `.work/<date>-<handle>/`: a piece's folder.

## Pieces of work

A piece is a label on the branch at hand: no branch of its own, no pull request. `yarn work open --title "..."` prints its names; `find`, `file`, `close` and `event` are the other commands.

```
handle          w-7-laws                     the number, then the title's words
its folder      .work/2026-12-12-w-7-laws/   local only
a commit's line Work: w-7-laws               and Task: N for a task of its plan
a brief's line  Work: w-7-laws.reviewer      first line of a sub agent's brief; the role is optional
```

Every design, spec, plan and handoff is a paper in the piece's folder, a path made by `yarn work file`. A piece takes no design or plan path. A plan's tasks are its `### Task N: <title>` lines; a task is done when a commit of the piece ends with `Task: N`.

## Laws

`.claude/laws.json` is the book. `.claude/laws.md` is made from it by `yarn work laws` and imported by `CLAUDE.md`; nothing rewrites `CLAUDE.md`. The book is checked when read. Only the owner makes, changes or repeals a law.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json), each `node --import tsx apps/work/src/hook.ts <name>`. A hook never fails the session: whatever goes wrong, it prints nothing and exits 0.

| Hook | Name | Does |
| --- | --- | --- |
| `SessionStart` | `session-start` | Records the session, prints the status and what needs the lead's attention |
| `UserPromptSubmit` | `user-prompt-submit` | Settles a typed `Q<n>` answer, and tells the session what the owner did on the site since it was last told |
| `SubagentStart` | `agent-started` | Gives the sub agent the laws |
| `PreToolUse`, `PostToolUse` on `Agent` | `agent-dispatched`, `agent-joined` | Record the agent, tied to the piece its brief names if any, and keep its brief |
| `SubagentStop` | `agent-reported` | Records its report, and keeps it whole |
| around a sub agent's tool calls | `agent-tool-call` | Notes what it is doing (of a shell command only its description) and its files: all it changed in its worktree, found by where its file tools write or a command first `cd`s; in the main checkout only those its file tools wrote |

## The site

`yarn work serve` runs Vite's dev server with the API as a plugin: a Vue 3 and Vuetify application in `site/`, no build step. It names the repository it serves, shows the status, and lets the owner answer a question, record an event, open and close a piece, settle a thing put off, and make, change and repeal a law and describe a situation. What it writes is read back by the prompt hook.

What it records is later put into Claude's context, so it is guarded (`src/server/guard.ts`):

- It answers only a `Host` of `127.0.0.1:<port>` or `localhost:<port>`, and only an `Origin` that is its own page.
- The API also needs the token of the run, in the header `x-work-token`. Only the served page is given it (a meta tag); it is never in a URL.
- A `Content-Security-Policy` allows only the page's own files, and a style element only with the run's nonce. Nothing is loaded from the net.
- The server takes no other port when its own is busy.

## Tests

Every test of `src/tests` is an `it.todo`, by the owner's word, until the implementation is done.
