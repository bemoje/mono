# The work

The root `CLAUDE.md` takes this file in under "Current practice": its list under Practice is practice. The commands, the event types, the hooks, the site and where the data lives are in the [README](README.md).

## The concept

You start each session with no memory of the ones before, so what is going on is kept outside you, in `.work/` of the main checkout, by `yarn work` (this app).

- **Piece of work**: one thing to be done, opened with a short title. Its handle (`w-7-laws`) names its folder, the last line of its commits and the first line of its sub agents' briefs, so each commit, agent and paper is tied to what it was for.
- **Paper**: a design, spec, plan, handoff or note of a piece, a file in its folder. The head of its plan is the piece's definition: its tasks, each on a model, and whether it has a Claude review and an owner review.
- **Step**: a task, the Claude review, the owner review or the tests, in that order, as far as the definition has them.
- **Stage**: the first step of a piece not done, computed each time from its definition, its commits and the events, and kept nowhere. Hooks and `yarn work close` refuse what is out of order, and say what the piece owes next.
- **Event**: a typed record, never changed once written. It outlives the session; the status and the site are made from the events.
- **Status**: `.work/status.md`, printed when a session starts, and the site (`yarn work serve`), where the owner reads, answers and records.
- **Question**: a matter that is the owner's, recorded with a number `Q<n>`, so it waits, not lost, until the owner answers in the chat or on the site.

## Practice

- A question, an open concern or a decision that is the owner's is recorded (`yarn work event awaiting-owner`), which gives it its number, and is written in your message as `Q<n>`. The owner answers in the chat, whenever they like, with a line that begins `Q<n>`. Something put off, by the owner's "later" or by you, is a `deferred` event.
- What is going on is in `.work/status.md`, printed when a session starts, and on the site (`yarn work serve`). Both are made from events: record what only the conversation knows with `yarn work event`, and keep no state in a file of your own.
- Every design, spec, plan and handoff is a paper of its piece of work, in that piece's folder under `.work/` (`yarn work file --name <name>.md --work <piece>` gives the path), and nowhere else: not `docs/`, not `.claude/plans/`, whatever a skill or a tool writes to by default. A plan approved in plan mode is filed there before the work starts.
- A spec or plan puts every check in a browser (an agent opening the site and trying things by hand) into one check at the very end of the piece of work, after its tests step, not a task of its plan. No task opens a browser: a task is verified by the gate and by what a shell can run (a command, `curl` against a route).
- A piece of work is opened with `yarn work open --title "<short title>"`, with `--claude-review` or `--owner-review` only when it is to have one: a review is never the default. It prints the handle and writes the plan with the head to fill in, the piece's definition: a line per task, `### Task N: <title> (<model>)`, from the second on `(<model>, split: model|scope)`. As few tasks as can be, often one: a task is split off only for another model or a scope too large for one sub agent; more than three wait for the owner's yes.
- Its steps run in order: each task (`task-N`, on its model), the Claude review (`review`) when defined, the owner review when defined (`yarn work` asks it), then the tests (`tests`). A sub agent does each step but the owner review, its brief beginning `Work: <handle>.<step>`. A task is the implementation with its tests as `it.todo('should ...')` with no body, and ends with a passing `yarn precommit` and a commit. The tests step fills in every `it.todo` and passes `yarn prepush`. Then a check in a browser, then `yarn work close`.
- A commit of a piece ends with the line `Work: <handle>` and its step: `Task: N`, `Task: review` or `Task: tests`; a step with nothing to commit is `yarn work event task-done`. Any other sub agent's brief begins `Work: <handle>.<role>`.
- A piece of work whose definition has a Claude review is reviewed against the rules of the root `CLAUDE.md` under "Code" and "Bob Martin" once, after all its tasks, by a sub agent that wrote none of it, given the diff and not your opinion of it. It applies its own fixes and commits after a passing `yarn precommit`.
- A gate run (`yarn precommit`, `yarn prepush`, `yarn prepublish`) writes its whole output to a log in the folder of the piece of work it is run for, `.work/<the piece's folder>/gate-<role>.log` (the role is `lead`, or the sub agent's), the same file for that role every time. Never `.work/gate.log`, and never a folder under `.work/` that is not a piece of work. The owner follows the newest live with `yarn gateLog`. `set -o pipefail; yarn precommit 2>&1 | tee <the log> | tail -15`. When it fails, read the log. When the work has no piece, no log file: run the gate plainly and read what it prints.
