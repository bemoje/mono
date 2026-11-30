---
'@mono/queue': major
---

`AsyncDependencyQueue` now reports what became of every task, and can be stopped.

New:

- `run()` resolves with a report: for every task its state (`passed`, `failed`, `skipped`, `not run`, `stopped`), why, what it returned or threw, and how long it took.
- `runsAfterEndOf` and `runsEvenAfterFailure` on a task, for cleanup that runs however the other tasks ended.
- `stop(reason)` and `end(reason)`, and a `stopMode` for each task (`wait`, `signal`, `signalAndWait`, `kill`); `run` is given a `RunControl` with the two `AbortSignal`s.
- `decideAtTurn` on a task, to skip it when its turn comes; `invalidate(name, reason)` to run a task and what waits on it again.
- The options `keepGoing`, `stopGracePeriodMs`, `killGracePeriodMs`, `displayNameOf`, `onStateChange` and `onInvalidate`; the methods `reportOf(name)` and `dependentsOf(name)`.
- The functions `findCycle`, which names a cycle, and `topologicalOrder`, the order the queue looks at its tasks in.
- `hasCircularDependencies` also counts `runsAfterEndOf`, and the error for a cycle names it.

Task definitions written for version 1 work as they are and run in the same order. `TaskMap` and `IAsyncDependencyQueueOptions` remain as deprecated names of `TaskDefinitions` and `AsyncDependencyQueueOptions`.

Breaking:

- A task that throws no longer causes an unhandled promise rejection (which ends a Node process). `run()` resolves, the task is `failed` in the report, the tasks that depend on it are `not run`, and nothing new starts unless `keepGoing` is set. Code that relied on the crash has to check the report.
- The `queue` property (the `p-queue` instance) is gone, and so is the dependency on `p-queue`.
- A queue runs once: a second `run()` rejects.
- A dependency that is not a task is refused by the constructor; it used to make `run()` reject.
- The type of a task's `run` is `(control: RunControl) => unknown` (it was `() => Promise<void>`), and `dependencies` is a readonly array.
- A `concurrency` below 1 counts as 1 (it was refused), and a fraction is rounded down.
