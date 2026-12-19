---
description: Save what only this conversation knows as events of the work (yarn work event), before a /compact
---

First, run /agent-status (`.claude/commands/agent-status.md`) so we don't forget details about running agents.

Record what only this conversation knows as events (`yarn work event <type> [--work <work> | --task <task>] --<field> <value> ...`: each type's options are its fields, `yarn work event <type> --help` lists them), so a session starting after the compact loses nothing that matters:

- `awaiting-owner`: each open question to the owner that is not yet recorded (`--question`, `--options`, `--says`, `--pick`), and each thing only the owner can do (`--kind action`); it gets its number.
- `deferred`: what the owner put off, and until what.
- `blocked`: what waits on something that is not the owner (a run, another agent, GitHub).
- `found`: something outside the work at hand that is not yet fixed or made a task of its own.
- `note`: a fact from the conversation that no committed file holds.

Record only what is not recorded yet and still true; settle what is over (`yarn work event settled --event Q12 --how done`). Check facts such as branch heads with git, not from memory. What is running and the state of git are recorded nowhere: the hooks and git know. Keep no state in a file of your own: `.work/status.md` and the page are made from the events.

Then say in one line that it is saved, so the owner can type `/compact`. You can't run `/compact` yourself.
