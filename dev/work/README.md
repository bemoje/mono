# @bemoje/work

How work is done in this repo with Claude Code: works, typed events, the laws, and a site where the owner reads and answers. Private: not published. What Claude is told of it is in [CLAUDE.md](/CLAUDE.md), and in the command [/work](/.claude/commands/work.md); [/do](/.claude/commands/do.md) makes a change with no work.

```sh
yarn work --help          # each command: yarn work <command> --help
yarn work serve           # the site, http://127.0.0.1:5917 (--port for another)
yarn work gate-log        # the log of the gate that runs now, followed live (also: yarn gateLog)
```

## Concepts

Claude starts each session with no memory of the ones before, so what is going on is kept outside it, in `.work/` of the main checkout, by `yarn work`.

- **Work**: one thing to be done, with a spec. It has [subtasks](#its-definition), a [stage](#its-stage) and its own branch and worktree, and [lands](#landing) on `dev`.
- **Subtask**: one unit of a work, done by one sub agent or one gate run: a build, the Claude review, the owner review, the tests, a gate, a check in a browser.
- **Lookup**: an agent of no work. It reads, and writes in the repository only in a worktree made for itself. The status and the site list the ones running.
- **Hold**: an open work that waits, until a date or what was said. No sub agent starts on it, and no session is told to go on with it, before it is started.
- **Queued item**: a thing to do later that has no spec yet, with the words that start it. Once started it becomes a work, and closes with it.
- **Group**: where a thing stands, [computed](#the-groups) as the stage is: backlog, in progress, paused, waiting on the owner, done.
- **Paper**: a spec, design, plan, handoff or note, a file in the directory of a work. No gate log is one.
- **Event**: a typed record, never changed once written. It outlives the session; the status and the site are made from the events.
- **Status**: `.work/status.md`, printed when a session starts, and the site, where the owner reads, answers and records.
- **Question**: a matter that is the owner's, recorded with a number `Q<n>`, so it waits, not lost, until the owner answers in the chat or on the site.

## Names

Names tie each commit, sub agent and paper to what it was for.

- A work: the handle `w-7-laws`, its directory `.work/2026-12-12-w-7-laws/`, its branch `w-7-laws` and its worktree `.claude/worktrees/w-7-laws`. A commit of it ends with `Work: w-7-laws` and `Subtask: N` for its subtask; a commit with no `Subtask:` line gets its subtask, or none, by `commit-placed`; a merge commit is of no subtask. A sub agent's brief begins `Work: w-7-laws.subtask-N`, or `Work: w-7-laws.plan` for its plan. A subtask that commits nothing is done by a `subtask-done` event.
- A queued item: the handle `b-2-new-command`, b for backlog (a q would read as a question), with its own counter. It has no directory, and no commit or brief names it.
- An event names its work with `--work`, a task's with `--task`, never both.

## Commands

- `open --from <event or work>`, with either form of `open`, records what the work came from: a work or a task by any of its names, `Q<n>`, or the id of an event. A name that fits nothing or several things stops it before a number is taken; a queued item is tied by `start --as` instead. What a work led to follows from it.
- `spec --title "..."` writes a new spec, `.work/specs/<slug>.md`, with the lines of its subtasks to fill in, and prints its path.
- `open --spec <file>` opens a work from a spec whose subtasks are a [definition](#its-definition): the spec moves into the work's directory as `spec.md`. `open --title "..." --text "..." --model <model>` opens one whose spec is those lines, with one build. Either makes the worktree on a branch of its own from the local `dev`, installs there and prints the names; when the worktree cannot be made, no work is opened.
- `subtask <work> --add "<title> (<kind>, <model>)"` adds a subtask to an open work, after the ones there, and writes it into its `spec.md`.
- `land <work>` [lands](#landing) a work on `dev` and closes it.
- `close [name] --given-up [--lose-commits]` gives a work up: its worktree and branch go when nothing would be lost, else only with `--lose-commits`. `close [name]` alone closes as done a work whose branch is gone, once every subtask of it is done.
- `hold <item> --until <when> [--starts-itself]` holds an open work: until a date, first in the text (`2026-12-19`), or what it waits on. Once the date has come (by the local day, that day included) a session's start says so, and the lead starts it on the owner's word only, or at once with `--starts-itself`, which needs a date. Held again, the new `--until` counts.
- `queue --title "..." --start "..."` queues an item with the words that start it: a slash command or a sentence. Git Bash makes a path of a word that begins with `/`, so there a space goes before it: `--start " /work ..."`.
- `start <item>` ends a hold; of a queued item it prints the start words, to act on, and marks it started. `start <queued item> --as <work>` ties it to the open one it became. `drop <queued item>` removes one that will not be done.
- `find [word]` prints the open works, or those a word names. `file --name <name>` prints the path of a new paper in a work's directory.
- `event <type>` records an event by hand, an option for each of its fields.
- `wait <what> <name> [--limit <time>]` [waits](#waiting) for a gate, an agent, an answer or a landing.
- `gate <gate> [--debug]` is what `yarn precommit`, `yarn prepush` and `yarn prepublish` run: `scripts/<gate>.sh`, its stdin closed, with its exit code (128 and the signal's number when a signal stops the gate). On a terminal it prints everything live, in color; else, without `--debug`, one line a step as it ends and the lines of no step, and for a failed step its last 40 lines. It writes all of it, plain, to `.work/gates/<start in ms>-<gate>.log` of the main checkout; a run that passes or is stopped deletes its log, a failed one keeps it until the next run in the same checkout starts. A step past [its limit](/README.md#gates) is stopped with every process it started and fails the gate, `step <name> ran longer than <limit>`; so is the running step when Ctrl+C, a kill or a closed terminal stops the gate. A script that has not ended 10 seconds after it was stopped is let go: the gate ends, and says that something may still be alive. What holds the output open 5 seconds after the script exited is stopped the same way. It records in `work.db` that the gate runs and how it ended, a passed or failed run with the tree it ended on; a run that cannot be recorded or logged still runs. A run is running while not ended and its process alive, for at most 2 hours; a stopped one neither passed nor failed. Its work is the open work whose branch it runs on.
- `gate-log [work]` follows the log of the gate that runs now, of that work or the newest of any, until the run ends or Ctrl+C. With none running it says so, and names the kept log of the last failed run of that work's worktree, or of any checkout.
- `gate-install [--check-cache]` runs `yarn install` as a step of a gate, marked and limited as each step; it is no step of `dk run`, which cannot start where it lacks a package.
- `gate-tree` prints the tree of the checkout, `gate-rewrote <before-tree> <after-tree>` the files that differ between two, and `gate-passed <gate> <checked-tree>` ends a gate: all are run by the gate scripts of `scripts/`. `gate-passed` fails, naming the files, when the tree is no longer `checked-tree`; else it prints `gate passed: <gate> on tree <short sha>` once it has recorded the pass, which ends what a passing gate prints. `views` writes the status file again, and prints how to ask an [owner review](#events) that is due. `serve` runs the site. `laws` writes `.claude/laws.md`. `backup-database` copies the database to `.work/work.backup.db`.

## Agents that ended

A sub agent with no report has ended without one after 30 minutes with no sign of life, and at once when its session starts anew (a start or a resume, not a compact) after its last sign: it died with the Claude Code that ran it. A later sign makes it running again. One that reported runs again from the start hook that runs when it is sent on, and by a sign more than 2 minutes after its report.

## Waiting

Nobody sleeps to wait for something the work app knows: `yarn work wait <what> <name>` returns the moment it happens, and at once when it has, printing what happened in one line.

| `<what> <name>` | Returns when                        | Prints                                       |
| --------------- | ----------------------------------- | -------------------------------------------- |
| `gate <work>`   | no gate runs in the work's worktree | how the last one ended, and which run it was |
| `agent <work>`  | no agent of the work runs           | who reported, and who ended without a report |
| `answer Q<n>`   | the question is answered            | the answer                                   |
| `landed <work>` | the work is on `dev`                | that it landed                               |

- `gate` says of the last run the tree it ended on and how long ago, so that a run before the one waited for is told apart from it, and of a failed one its log.
- A work is named by any of its names. With `dev` in place of a work, `gate` and `agent` are of the main checkout and of the agents of no work.
- Exit code 0 when it happened, 1 when it can no longer happen (`landed` of a work given up, `answer` of a question dropped), 3 past `--limit` (`10m`; a number with `s`, `m` or `h`), saying what it still waits for. A shell call ends a command after 2 minutes, at most 10 when given a timeout: give it one longer than the limit, or run it in the background.
- It looks twice a second at what the hooks and the gates recorded. A wait started at the same moment as a gate may look before the gate has recorded its start.
- `agent` does not wait for an agent whose step is that same wait, so one in the foreground waits neither for itself nor for another doing the same. In the background it waits for its own agent too.
- An agent run in the foreground joins its work only when it ends, so while it runs no `wait agent` and no status counts it.
- A wait is recorded in `work.db` while it lasts, as a gate run is: its checkout, its process and when its limit is up. One whose process died is none.
- It shows only on the sub agent that runs it, that of the lead or of a shell of the owner's on none. The process knows no agent, so the hook before a sub agent's shell command notes what each `yarn work wait` in it waits for, and a wait goes to the closest note of the same target: one of a minute before at most, or of a command that still runs. It may so be wrong: agents that start the same wait together may swap them; a wait the lead or the owner starts within that minute may be taken for the agent's; and one whose name is a shell variable, or that a background command starts over a minute in, shows on none.

## Steps

A step of a sub agent is one tool call, or the time between two. The hooks around its tool calls keep the step that runs now, and the two tool calls that were the step before it. Of each: the tool with a short form of its input (a file, a description or what it waits for, never a command) or that it thinks, and since when. Of calls that run at the same time the one started last is shown.

A step that runs longer than 10 minutes has a yellow dot, longer than 20 a red one (`workSteps` of [`repo.config.ts`](/repo.config.ts)). A step that runs `yarn work wait` for what has happened is yellow at once. The dot is computed when it is read and kept nowhere. Each running agent's step, its age, its dot and what it waits for are in the status, as of when that was written (`yarn work views`), and on the site.

## State

In the main checkout, which a worktree reaches too; mono ignores `.work/`. Nothing is written through a link that leads out of the main checkout, nor moved or removed through any: the command fails, naming the link. The same holds for the laws, and for what Vite writes for the site. A spec is opened only from inside the main checkout.

`.work/` is a private git repo of its own, [backed up by a push of mono](/README.md#gates) with `work.backup.db`, a copy of the database, in place of the live one. On a new machine, restore it from the root of mono, before a session of Claude Code or a gate has made a `.work/` there:

```sh
git clone https://github.com/bemoje/mono-work.git .work
cp .work/work.backup.db .work/work.db
```

- `.work/work.db`, SQLite: the events, never changed; the runs of the gates going on, the newest ended of each other checkout and the failed ones whose log is kept, a gate's start clearing those ended in its own; the [waits](#waiting) that last; of each sub agent the worktree it works in, the [step](#steps) it is at and the two before, its last wait commands, its brief, report and what the lead told it, deleted a week after its last sign.
- `.work/status.md`: what a session gets at its start, made from the events (`yarn work views`).
- `.work/specs/`: specs not yet opened.
- `.work/gates/`: the logs of the gates going on and of failed ones, made when first needed and ignored by the repo of `.work/`.
- `.work/<date>-<handle>/`: the directory of a work, moved to `.work/.done/` when it closes. It holds its papers.

## Events

Their types and fields are one table, and every write is checked by it.

- Sessions and sub agents, recorded by the hooks: `session-started`, `agent-dispatched`, `agent-joined`, `agent-reported`. An agent that stops with no report is noticed, and the lead records its `agent-reported`.
- Works: `work-opened`, `work-landed`, `work-closed`, `subtask-done`, `commit-placed`, and `gate-passed` of a gate. Opening, landing and closing are done by their commands, not by `event`.
- What waits, recorded by the commands and the site: `held` (of a work; `deferred` puts off one matter and holds nothing), `queued`, `start-asked` (the owner's, on the site, also of something left open, by its event), `started` (a hold is over; a queued item is started, as the work it names). A dropped item is `settled`.
- The owner's: `awaiting-owner` (a question, numbered `Q<n>`, of at most four options, as many as a choice prompt takes, and always a pick, the recommended option first; `event` prints how to ask it in one), `question-reworded`, `deferred`, `settled`, `decision`. An owner review, which `yarn work` asks itself, is asked the same way: a session's start and each command that writes the status file print how, until it is answered.
- Laws: `law-proposal` (numbered and asked the same way; a yes makes no law), `law-doubted`, `law-broken`. The rest: `blocked`, `found`, `note`.

A gate pass records the tree it passed on, what `git add --all` would commit, and is refused when that changed while the checks ran, though not for an edit made while the earlier, rewriting steps ran. It is of each commit that has that tree: one made with a further edit, or of only a part, has none. A work needs a pass on its newest commit: the tip of its branch, also once a merge commit that names the branch has merged it and it is gone, else the newest that names the work. A pass recorded with no tree, as before, is of the commit it ran on, a merge of it, or the commit made on it next.

## Works

A work is a label on a branch. It starts with its spec; where the owner's yes is owed, it comes before `open`, and `yarn work` does not check it.

### Its definition

The head of its spec: its subtasks in order, one line each.

```md
### Subtask 1: <title> (build, <model>)

### Subtask 2: <title> (review, <model>)

### Subtask 3: <title> (tests, <model>)

### Subtask 4: <title> (gate: yarn prepush)
```

The kinds are `build`, `review`, `owner-review`, `tests`, `gate` and `browser-check`. A definition is one subtask or more, of any kinds, numbered from 1 in the order they are done. `owner-review` and `gate` take no model, the rest do, and a gate is `gate: yarn prepush`. `yarn work spec` writes lines for a build, the review, the tests and the gate; its author keeps what the work needs. A build writes its tests as `it.todo` for the `tests` subtask, and in full when there is none; one that changes the site has the browser test of what it changed among them. `open --spec` names every problem it finds.

A work of one build has no plan: its builder designs it. A work of more than one build has a plan before its first subtask, by a sub agent of role `plan`, into its directory, of what more than one subtask depends on; a build added once a subtask is done owes none.

### Its stage

Computed from the definition, the commits and the events, and kept nowhere: the first that is not done of the plan (when it has one), each subtask in order, then ready to land. A build, review, tests or browser check is done by a commit with its `Subtask:` line, or a `subtask-done`; the owner review by the owner's approval, which `yarn work` asks as a question; a gate by a pass of its gate after the subtask before it, on the newest commit that is of no later subtask. A held work is on hold in place of all of them, with what it waits on; what is done stays done.

### The groups

The status shows, in this order:

1. **Backlog**, the oldest first: queued items, specs with no work opened, held works with no commit of theirs.
2. **In progress**: open, not held and not waiting on the owner; a blocked one is marked. A queued item that is started and not yet tied is here.
3. **Paused**, the oldest first: held, with a commit of theirs.
4. **Waiting on the owner**: an open question of theirs, or an owner review.
5. **Done**: closed in the last week; a count in the status.

### Landing

`yarn work land <work>`, run from the main checkout, lands the work and closes it, nothing forced:

1. It refuses, saying why, while the work is held or has no definition, an agent of it or a gate in its worktree runs, a subtask that is not a gate is not done, its branch or worktree is gone, the worktree is not clean, is on another branch or has a rebase unfinished, the main checkout is not on `dev`, or the origin holds commits of `dev` that the local `dev` lacks.
2. It rebases the branch on the local `dev`, unless that is in it already. A conflict stops it, the rebase left as it stands. A merge commit on the branch stops it too, as a rebase loses what that changed: `dev` is then merged in by hand.
3. It runs `yarn prepush` in the worktree, unless the tree of the tip has a pass, and commits what that rewrote. This is the work's gate subtask. A failed gate stops it, with what the gate printed, the path of its log among it.
4. It fast-forwards the `dev` of the main checkout to the tip and installs there; it stops when `dev` got another commit since. An edit in the way stops it, naming the file, also one of a file git ignores, and `dev` and the files stay as they were.
5. It pushes that tip to `dev`, never forced. A refused push stops it, saying what the origin holds.
6. It removes the worktree and the branch, neither forced, and closes the work.

One that stopped is run again, and goes on.

A work with an `owner-review` has a pull request and is never rebased, as its branch is pushed: `land` merges `origin/dev` into it in place of step 2, gates, pushes the branch, marks the pull request ready and stops. With no pull request, or a closed one, it stops at once. Run again once the owner has merged it, `land` brings `dev` to the origin's and removes the worktree and the branch, on the origin too.

### The stops

1. On `Agent`, a hook that fails open (on its own error it lets the call through): a brief that names a work that is not open is refused, and so is one of a held work, whatever its role, saying until what and that `yarn work start` ends it. A brief whose role is a subtask (`subtask-N`) is refused unless the work is at that subtask and the model is its definition's; the first build of a work of more than one build is refused until its plan is there; a role of several subtasks is refused.
2. On `Write`, `Edit` and `NotebookEdit`, the write guard, which fails open too: in the main checkout and the worktrees of works a sub agent writes only in the worktree and the directory of its own work, a lookup nowhere. Any other worktree, as one Claude Code makes for an agent, and what is outside the repository are open to all. An agent is known by its join, or before that by the call that dispatched it, which Claude Code notes beside the transcript; one known by neither writes in the worktree and the directory of any open work. The lead is not checked. It sees the file tools only: a shell command writes where it will.
3. `yarn dk todo-tests`, which `yarn prepush` and `yarn prepublish` run, fails while a test is `it.todo`.
4. `yarn work land` refuses as [above](#landing), and `yarn work close` without `--given-up`, as the site's close as done, a work whose branch is there.

## Tasks

A task is read and closed, and none is opened: it has a handle `t-3-fix-typo`, its directory, and commits that end with `Task: t-3-fix-typo`. `close` closes it once it is not held, no agent of it is running and its newest commit, or a later one that holds it, has a [gate pass](#events); `--given-up` closes it anyway.

## Hooks

Set in [`.claude/settings.json`](/.claude/settings.json). None fails the session: an error goes to stderr.

- `session-start` writes the status and prints it, with what needs the lead's attention.
- `user-prompt-submit` settles a chat line that begins `Q<n>` as that question's answer, and tells the session what the owner did on the site. `/q` asks for the same.
- `agent-dispatched` is the first [stop](#the-stops), and records the call of a sub agent, of its work or of none; it rewrites nothing. `agent-joined` and `agent-reported` record what an agent is and reports, `agent-started` notes each of its starts, and `agent-tool-call` its [step](#steps), after a failed call too, and of a shell or file tool the worktree it works in. `agent-write` is the write guard. `agent-started` also gives every sub agent the laws.
- `agent-told`, before the lead's `SendMessage`, keeps the message with the sub agent it goes to, by its ID or the description of exactly one that runs. It is async, about 0.2 s of its own process, and prints nothing.
- A sub agent's shell command that sleeps longer than 30 seconds (`sleep`, `Start-Sleep`, `timeout /t`, in all or in a loop) gets one line saying to use `yarn work wait`, and is never refused. Only a hook that is waited for reaches the agent for sure, so the settings run `agent-tool-call` before such a call without `async`, picked by a pattern of the shell: one process either way.

## Laws

`yarn work laws` makes `.claude/laws.md`, which `CLAUDE.md` imports, from the book `.claude/laws.json`. Only the owner changes a law.

## The site

`yarn work serve` runs the site, a Vue 3 page and its API; `yarn startWorkApp` (`yarn dk start-work-app`) opens it in the browser too. It shows what is so now, in four places: the front page, the page of a work, Laws and [Reports](#reports). `?` shows the keys, `Ctrl+K` searches, the closed works of the week and the tasks among what it finds.

The front page:

- **Waiting for you**: each open question, answered in place. A click chooses an option, the recommended first, and Answer sends it with what is typed beside it. An action shows its steps and Done, which is Answer once words are typed: they are sent in place of `done`.
- **Work items**: a row a work or task: what it is at, its agents and files, its branch or pull request, when it last changed. Running first, then up next (held, queued, specs not opened), then what was done today, of which five show at first. A click opens its page; a queued item opens in place, with what starts it.
- **Agents**: a row a running agent, with the dot and age of its step, what it waits for and its gate. A click goes to its subtask.
- **Other things**: what is not pushed, the gates of the main checkout with the end of their logs, what is left open (done, drop it, start as a work), the notes and decisions of no work, and laws proposed, doubted or broken. Record records on no work.

The page of a work (`#/w-7`, `#/t-3`) has Record, Hold or Start, and Close; its open questions; the opening of its spec and its links (branch, worktree, pull request, commits, what it came from and led to); its subtasks, a running one with its agent's step, the two before, its wait and its gate, and each with its agents' brief, what they were told and their report; its files with what each gained and lost; what was said in it; and its papers, rendered. A closed work has it for a week.

The address says the place, the question, subtask or paper (`#/Q21`, `#/w-7/subtask-2`, `#/w-7/spec.md`, `#/laws/LAW-3`). A link of before opens the page of the work or task it names, else the front page.

Hold (`Shift+H`) holds a work or a task at once. Start (`Shift+S`), on what is held or queued, only asks: the site starts no session. Start as a work, on something left open, asks the same way, and Claude opens the work with `--from`. All are told to Claude with the owner's next message, by the prompt hook, with what to do; an asking of what is held or queued stays in the status and its attention until `yarn work start`.

A gate's log is asked for by the run, every half second while the page shows it: the server finds the run in `work.db`, reads its log from the `point` its last answer gave, keeps nothing between requests, and opens no path a request names. The page keeps the last 100,000 characters.

A pull request is asked of `gh` in the background, of open works with an owner review, at most once a minute each, while a page asks.

### Reports

What [devkit's reports](/dev/devkit/README.md#usage) find of the repo, each as a table that sorts by a column and filters by words. A report is stored, made by its button (the slow ones) or asked: it takes a tag query or a file, and nothing of it is stored ([which is which](/dev/devkit/src/lib/report/REPORTS.ts)). `m` makes the selected one again, `Shift+M` all that are stored, `i` types an asked one's input.

A stored report is stale when the tree is no longer the one it was made of, and some also when the commit, or what git ignores and they read, is another. There is no schedule: the server looks when the place is opened, then at most twice a minute while the tab is seen. The report shown is made at once when stale or missing; the others on opening, and after that only once two looks in a row found the same state. Devkit makes them in a process of its own, one at a time: the report shown stops a making of many, whose rest comes after it. The change stream brings each in as it lands. One that devkit could not write is not tried again by itself until the state is another.

The server is that of the checkout it runs from: its tree, its reports and its devkit.

`/api/front`, `/api/work` and `/api/find` are answered in a process of their own (unless the server is given another git than the real one, as a process takes no function), so the server answers others meanwhile, with git read while it goes on and the worktrees side by side. A process that ends, or gives no answer in 30 seconds, refuses what waits for it, and the next request starts another. It is no thread, and the work app has none: on Windows a process started while another thread starts a git holds the pipe of that git, and the wait for the git lasts as long as that process ([`startPageProcess.ts`](src/server/startPageProcess.ts)). A git that the server itself waits for is given up after 60 seconds. What the process keeps from one answer to the next is made again when what it was made of has changed ([`keptReads.ts`](src/server/keptReads.ts)), and after ten minutes in any case, as git also goes by files that are not looked at (the owner's own ignore file): the status but for the agents, at an event, a moved branch, a paper or the law book; the files of a worktree, at its head, its index, dev, or anything under it but what is installed, cached or built, which the process watches on Windows and macOS (elsewhere they are read each time). The first read of a worktree in an hour may be done twice, as Windows reports the access times it touches as a change.

### Security

The HTML of a text is Markdown with raw HTML off, in which only a link to the web is a link and no image is fetched; the page cuts it down again before it shows it. A tooltip and a row of Search show its words with no marks. `/api/shell`, `/api/front`, `/api/work?name=`, `/api/laws`, `/api/things` and `/api/gate?run=` answer as [`siteTypes.ts`](src/server/siteTypes.ts) has it. What it records goes into Claude's context, so it listens on `127.0.0.1` only, checks the `Host` and `Origin` of a request and the run's token, lets the page load nothing but its own, serves only what the repository and git allow (never `.env`, `.git` or another work's or task's directory), and checks every write by its type. A report's name is one of the known ones, an asked report's input goes to devkit as arguments after `--` with no shell (a file only inside the repo, a tag query only if it can be read), and what a report holds is shown as text.

## Tests

Only the tests of the [scope](../../README.md#test-scope).
