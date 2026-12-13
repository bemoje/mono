---
'@bemoje/devkit': minor
---

A run that passes leaves no task stale: a task that read a file a later task then rewrote (with `--fix`, a fixer after it) runs again at once, in a next round, with what comes after it; at most 3 such rounds, then the run fails and names the tasks and files that undo each other. The summary says `ran again (n): <tasks>, after <task> wrote <file>` in place of the notes "sees the change at its next run".

With `--fix`, `prettier` runs first of the fixers after `install`: it writes most often, and now no other fixer has read a file before it formats it.
