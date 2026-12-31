---
description: Check background tasks or sub agent status/progress and verify not stuck in loop.
---

Check whether any background tasks or any agents are stuck. Check ALL of these, not only the agents:

1. **Every background shell of this session**, the ones the "background tasks" panel lists, including old ones started before a compaction or by an agent that has since finished. Do not go by memory of what you started: list the processes. On Windows, one command does it: every `bash.exe`, `sh.exe`, `sleep.exe`, `grep.exe`, `tail.exe` and `node.exe` with its age, its parent and its command line (`Get-CimInstance Win32_Process`). A shell whose parent is `claude.exe` and that is older than a few minutes is a background task, whatever its command line shows: the line holds only the harness's wrapper, not the command it runs, and one that never ran anything has no child and no CPU time.
2. **Every running agent**: its step, how long that has run and its [dot](../../dev/work/README.md#steps), under `## Running agents` of `.work/status.md` once `yarn work views` has written it; a red dot is what to look at. Then its worktree when it has one (files changed, time of the last edit, last commit) and the processes running in it.
3. **Orphans**: shell or filter processes whose parent is gone.

For each task and agent: determine whether its latest command has run for over 10 min. If so, read the contents of the command and verify it makes sense that it takes that long. Claude often sets a waiting loop (`until grep -q ... file; do sleep N; done`, `until [ -f file ]; do sleep N; done`, `tail -f ... | grep`) and the thing it waits for never comes: the log it polls was replaced, the run it watches died, or the line it greps for is never printed. A waiting loop older than the longest thing it could be waiting for (`yarn prepush` is some minutes) is stuck. A gate ends by itself, as each step of it has a time limit; `yarn work gate-log` shows what a running one does. For anything else that is old, check that it is working on something: producing output, using CPU, or writing files.

Resolve any found issues: stop the stuck loops and the orphans (say which and why), and leave alone what belongs to a running agent or to the owner (`yarn startWorkApp`, `yarn work serve`, a dev server, an editor's own processes).

Note: Aim for all the checking parts of the above (ie. not incl. resolving problems found) to take around 5 to 20 seconds. If more, you are too thorough.

---

Then, report:

- The background tasks: one line each for what was stuck and stopped, and one line saying how many are left and that they are fine. Nothing stuck: say so in one line.
- Just for the agents, a status table (also include a rough progress 0-100 % estimate).

---

Lastly, the hook records `agent-reported` for each agent that reports. For a finished agent with no report of its own, record what it did and what is still needed from it (`yarn work event agent-reported --work <work> --agent <its ID> --did "..." --needs "..."`, with no `--work` for a lookup), then say where the status is. Just say: `status: .work/status.md, and the site (yarn work serve): http://127.0.0.1:5917`
