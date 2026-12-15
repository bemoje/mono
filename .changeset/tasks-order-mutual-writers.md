---
'@bemoje/tasks': minor
---

Two tasks that each write what the other reads, with no declared order, are no longer refused: they run one after the other (a `'writesEachOther'` edge), in the order the other edges and the teardowns give them, else as named, unless that makes a cycle. The second runs however the first ended; the first may run again in a next round. A `'runsBeforeWriters'` note, which `formatPlan` prints as a `warning:` line, names each task put before such tasks.
