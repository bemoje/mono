# @bemoje/work

How work is done in this repo with Claude Code: works, tasks, typed events, the laws, and a site where the owner reads and answers. Private: not published. What Claude is told of it is in [CLAUDE.md](/CLAUDE.md), and in the commands [/work](/.claude/commands/work.md) and [/task](/.claude/commands/task.md); [/do](/.claude/commands/do.md) makes a change with neither.

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
yarn work gate-log        # the newest gate log, followed live (also: yarn gateLog)
```

## Concepts

Claude starts each session with no memory of the ones before, so what is going on is kept outside it, in `.work/` of the main checkout, by `yarn work`.

- **Work**: one thing to be done that needs a spec. It has [subtasks](#its-definition), a [stage](#its-stage) and its own branch and worktree.
- **Subtask**: one unit of a work, done by one sub agent or one gate run: a build, the Claude review, the owner review, the tests (if there is something to test), a gate, a check in a browser.
- **Task**: a thing done right away, with no spec, that belongs to no work: one sub agent, on `dev`, with no subtasks, no stage and no review. [See Tasks](#tasks).
- **Hold**: an open work or task that waits, until a date or what was said. No sub agent starts on it, and no session is told to go on with it, before it is started.
- **Queued item**: a thing to do later that has no spec yet, with the words that start it. Once started it becomes a work or a task, and closes with it.
- **Group**: where a thing stands, [computed](#the-groups) as the stage is: backlog, in progress, paused, waiting on the owner, done.
- **Paper**: a spec, design, plan, handoff, note or gate log, a file in the directory of a work or a task.
- **Event**: a typed record, never changed once written. It outlives the session; the status and the site are made from the events.
- **Status**: `.work/status.md`, printed when a session starts, and the site, where the owner reads, answers and records.
- **Question**: a matter that is the owner's, recorded with a number `Q<n>`, so it waits, not lost, until the owner answers in the chat or on the site.

## Names

Names tie each commit, sub agent and paper to what it was for.

- A work: the handle `w-7-laws` and its directory `.work/2026-12-12-w-7-laws/`. A commit of it ends with `Work: w-7-laws` and `Subtask: N` for its subtask; a commit with no `Subtask:` line gets its subtask, or none, by `commit-placed`; a merge commit is of no subtask. A sub agent's brief begins `Work: w-7-laws.subtask-N`, or `Work: w-7-laws.plan` for its plan. A subtask that commits nothing is done by a `subtask-done` event.
- A task: the handle `t-3-fix-typo` (its own counter) and its directory `.work/2026-12-12-t-3-fix-typo/`. A commit of it ends with `Task: t-3-fix-typo`; a sub agent's brief begins with that line.
- A queued item: the handle `b-2-new-command`, b for backlog (a q would read as a question), with its own counter. It has no directory, and no commit or brief names it.
- An event names its work with `--work` and its task with `--task`, never both.

## Commands

- `spec --title "..."` writes a new spec, `.work/specs/<slug>.md`, with the lines of its subtasks to fill in, and prints its path.
- `open --spec <file>` opens a work from a spec whose subtasks are a [definition](#its-definition): the spec moves into the work's directory as `spec.md`, its names are printed. It is the only way to open a work.
- `task --title "..."` opens a task and prints its names.
- `close [name]` closes a work or a task, by any of its names, once it may; `--given-up` closes it whatever it owes.
- `hold <item> --until <when> [--starts-itself]` holds an open work or task: until a date, first in the text (`2026-12-19`), or what it waits on. Once the date has come (by the local day, that day included) a session's start says so, and the lead starts it on the owner's word only, or at once with `--starts-itself`, which needs a date. Held again, the new `--until` counts.
- `queue --title "..." --start "..."` queues an item with the words that start it: a slash command or a sentence. Git Bash makes a path of a word that begins with `/`, so there a space goes before it: `--start " /work ..."`.
- `start <item>` ends a hold; of a queued item it prints the start words, to act on, and marks it started. `start <queued item> --as <work or task>` ties it to the open one it became. `drop <queued item>` removes one that will not be done.
- `find [word]` prints the open works and tasks, or those a word names. `file --name <name>` prints the path of a new paper in a work's directory.
- `event <type>` records an event by hand, an option for each of its fields.
- `gate <gate> [flags...]` is what `yarn precommit`, `yarn prepush` and `yarn prepublish` run: `scripts/<gate>.sh` with the flags, its output and exit code (128 and the signal's number for a signal). It records in `work.db` that the gate runs and how it ended; a run that cannot be recorded still runs. A run is running while not ended and its process alive, for at most 2 hours; Ctrl+C, a kill or a closed terminal makes it stopped, neither passed nor failed.
- `gate-tree` prints the tree of the checkout, and `gate-passed <gate> <checked-tree>` ends a gate: both are run by the gate scripts of `scripts/`. `gate-passed` fails, naming the files, when the tree is no longer `checked-tree`; else it prints `gate passed: <gate> on tree <short sha>` once it has recorded the pass, so a passing run's log ends with it. `gate-log` prints the newest gate log and follows it until Ctrl+C; a newer one is followed when it starts. `views` writes the status file again, and prints how to ask an [owner review](#events) that is due. `serve` runs the site. `laws` writes `.claude/laws.md`. `backup-database` copies the database to `.work/work.backup.db`.

## State

In the main checkout, which a worktree reaches too; mono ignores `.work/`. Nothing is written through a link that leads out of the main checkout, nor moved or removed through any: the command fails, naming the link. The same holds for the laws, and for what Vite writes for the site. A spec is opened only from inside the main checkout.

`.work/` is a private git repo of its own, [backed up by a push of mono](/README.md#gates) with `work.backup.db`, a copy of the database, in place of the live one. On a new machine, restore it from the root of mono, before a session of Claude Code or a gate has made a `.work/` there:

```sh
git clone https://github.com/bemoje/mono-work.git .work
cp .work/work.backup.db .work/work.db
```

- `.work/work.db`, SQLite: the events, never changed; the runs of the gates going on and the newest ended, which a gate's start clears.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`).
- `.work/specs/`: specs not yet opened.
- `.work/<date>-<handle>/`: the directory of a work or a task, moved to `.work/.done/` when it closes. It holds its papers and the log of each gate run for it, `gate-<role>.log`.

A work's worktree is `.claude/worktrees/<handle>`, on a branch of the same name; `/work` gives the git commands, `yarn work` makes none.

## Events

Their types and fields are one table, and every write is checked by it.

- Sessions and sub agents, recorded by the hooks: `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported`. An agent that stops with no report is noticed, and the lead records its `agent-reported`.
- Works and tasks: `work-opened`, `work-closed`, `task-opened`, `task-closed`, `subtask-done`, `commit-placed`, and `gate-passed` of a gate. Opening and closing are done by their commands, not by `event`.
- What waits, recorded by the commands and the site: `held` (of a work or a task; `deferred` puts off one matter and holds nothing), `queued`, `start-asked` (the owner's, on the site), `started` (a hold is over; a queued item is started, as the work or task it names). A dropped item is `settled`.
- The owner's: `awaiting-owner` (a question, numbered `Q<n>`, of at most four options, as many as a choice prompt takes, and always a pick, the recommended option first; `event` prints how to ask it in one), `question-reworded`, `deferred`, `settled`, `decision`. An owner review, which `yarn work` asks itself, is asked the same way: a session's start and each command that writes the status file print how, until it is answered.
- Laws: `law-proposal` (numbered and asked the same way; a yes makes no law), `law-doubted`, `law-broken`. The rest: `blocked`, `found`, `note`.

A gate pass records the tree it passed on, what `git add --all` would commit, and is refused when that changed while the checks ran, though not for an edit made while the earlier, rewriting steps ran. It is of each commit that has that tree: one made with a further edit, or of only a part, has none. A work needs a pass on its newest commit: the tip of its branch, also once a merge commit that names the branch has merged it and it is gone, else the newest that names the work. A task needs one on its newest commit, or on a later one that holds it. A pass recorded with no tree, as before, is of the commit it ran on, a merge of it, or the commit made on it next.

## Works

A work is a label on a branch. It starts with its spec, written by the owner and the lead together; the owner's yes comes before `open --spec`, and `yarn work` does not check it.

### Its definition

The head of its spec: its subtasks in order, one line each.

```md
### Subtask 1: <title> (build, <model>)

### Subtask 2: <title> (review, <model>)

### Subtask 3: <title> (tests, <model>)

### Subtask 4: <title> (gate: yarn prepush)
```

The kinds are `build`, `review`, `owner-review`, `tests`, `gate` and `browser-check`. A definition is one or more builds, the review, an `owner-review` if there is one, the `tests` if there is something to test, a `gate: yarn prepush`, and a `browser-check` only when the owner asks for one, in that order. `owner-review` and `gate` take no model, the rest do. `yarn work spec` writes the tests line; its author removes it when there is nothing to test, and then no build writes an `it.todo`. A build that changes the site writes the browser test of what it changed, as an `it.todo` like its other tests. `open --spec` names every problem it finds.

A work of one build has no plan: its builder designs it. A work of more than one build has a plan, by a sub agent of role `plan`, into its directory, of what more than one subtask depends on.

### Its stage

Computed from the definition, the commits and the events, and kept nowhere: the first that is not done of the plan (when it has one), each subtask in order, then ready to close. A build, review, tests or browser check is done by a commit with its `Subtask:` line, or a `subtask-done`; the owner review by the owner's approval, which `yarn work` asks as a question; a gate by a pass of its gate after the subtask before it. A held work is on hold in place of all of them, with what it waits on; what is done stays done.

### The groups

The status and the lists of the site show, in this order:

1. **Backlog**, the oldest first: queued items, specs with no work opened, held works and tasks with no commit of theirs.
2. **In progress**: open, not held and not waiting on the owner; a blocked one is marked. A queued item that is started and not yet tied is here.
3. **Paused**, the oldest first: held, with a commit of theirs.
4. **Waiting on you** (in the status, on the owner): an open question of theirs, or an owner review.
5. **Done**: closed in the last week; a count in the status.

### The stops

1. On `Agent`, a hook that fails open (on its own error it lets the call through): a brief of a held work or task, whatever its role, is refused, saying until what and that `yarn work start` ends it. A brief whose role is a subtask (`subtask-N`) is refused unless the work is at that subtask and the model is its definition's; the first build of a work of more than one build is refused until its plan is there; a role of several subtasks is refused.
2. `yarn dk todo-tests`, which `yarn prepush` and `yarn prepublish` run, fails while a test is `it.todo`.
3. `yarn work close` refuses a work that is not ready to close.

## Tasks

A task runs on `dev`, with no worktree. It is closed once it is not held, no agent of it is running and its newest commit has a [gate pass](#events); `--given-up` closes it anyway. A task the hook opened closes by itself when its agent reports and the task has no commit.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json). None fails the session: an error goes to stderr.

- `session-start` writes the status and prints it, with what needs the lead's attention and the open tasks.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the site. `/q` asks for the same.
- `agent-dispatched` is the first stop. A brief that names no open work or task gets a task, titled by its description, and the brief is rewritten to begin `Task: <handle>`; the call is given the permission decision `allow`. `agent-joined` and `agent-reported` record what an agent is and reports, each by its work or task, and `agent-tool-call` what it is doing. `agent-started` gives every sub agent the laws.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## The site

`yarn work serve` runs the site, a Vue 3 page and its API: the Inbox (what needs the owner, what is running, what is left open; a running agent is one row with its work or task, and `o` goes to that one), the Tasks and Works lists (`g t`, `g o`: by [group](#the-groups), a queued item in both, a spec in Works; the tabs count the works and tasks open), Activity, Laws and [Reports](#reports) (`g r`). `?` shows the keys. The pane beside the Tasks or Works list holds all of the selected one: its head (state, a work's stage and the buttons Spec, Design and Plan, Record, Close, Hold or Start), and its lists (a work's subtasks, the story, the papers). A row chosen there fills the pane, with a bar back to the lists; `Enter` takes the keys into the pane and `Esc` back. The address keeps it: `#/works/w-7`, `#/tasks/t-3/<row>`. A filter (`/`) that hides the selected one selects the top row it leaves; a link to one it hides clears it. By default the pane is 40% of the width; a width dragged is kept, a double click on the border puts it back. `yarn startWorkApp` (`yarn dk start-work-app`) opens it in the browser too.

Hold (`Shift+H`) holds a work or a task at once. Start (`Shift+S`), on what is held or queued, only asks: the site starts no session. Both are told to Claude with the owner's next message, by the prompt hook, with what to do; an asking stays in the status and its attention until `yarn work start`.

The top bar's button Watch gate log (`g g`), after the tabs, pulses while a gate runs, is red when none runs and the newest that ended failed, and names them in its title. It opens the newest gate log, live, under a heading with the work or task that runs it, its role, and the state of that log: `passed` (its last line is that `gate-passed` line) or when it was last written. A line under it is of the gates: which runs where and since when, or which failed, and that the log shown is not that run's when it is older than the run. The gates come in `/api/site`, and the change stream counts a gate starting, ending or its process dying. It asks `GET /api/gate-log?point=` every 250 ms only while it is open; the server finds the newest log itself, reads from the `point` its last answer gave, keeps nothing between requests, and opens no path a request names. The page keeps the last 400,000 characters.

### Reports

What [devkit's reports](/dev/devkit/README.md#usage) find of the repo, each as a table that sorts by a column and filters by words. A report is stored, made by its button (the slow ones) or asked: it takes a tag query or a file, and nothing of it is stored ([which is which](/dev/devkit/src/lib/report/REPORTS.ts)). `m` makes the selected one again, `Shift+M` all that are stored, `i` types an asked one's input.

A stored report is stale when the tree is no longer the one it was made of, and some also when the commit, or what git ignores and they read, is another. There is no schedule: the server looks when the place is opened, then at most twice a minute while the tab is seen. The report shown is made at once when stale or missing; the others on opening, and after that only once two looks in a row found the same state. Devkit makes them in a process of its own, one at a time: the report shown stops a making of many, whose rest comes after it. The change stream brings each in as it lands. One that devkit could not write is not tried again by itself until the state is another.

The server is that of the checkout it runs from: its tree, its reports and its devkit.

### Security

What it records goes into Claude's context, so it listens on `127.0.0.1` only, checks the `Host` and `Origin` of a request and the run's token, lets the page load nothing but its own, serves only what the repository and git allow (never `.env`, `.git` or another work's or task's directory), and checks every write by its type. A report's name is one of the known ones, an asked report's input goes to devkit as arguments after `--` with no shell (a file only inside the repo, a tag query only if it can be read), and what a report holds is shown as text.

## Tests

Only the tests of the [scope](../../README.md#test-scope).
