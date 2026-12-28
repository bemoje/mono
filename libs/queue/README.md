# @bemoje/queue

Async task queue with dependency resolution, priority scheduling, and concurrency control.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**AsyncDependencyQueue**](./src/AsyncDependencyQueue.ts): Represents an asynchronous queue that manages task execution based on dependencies and priority.
- [**findCycle**](./src/findCycle.ts): Finds a cycle in a graph: the nodes on it in order, with the first one again at the end (`a, b, a`).
- [**hasCircularDependencies**](./src/hasCircularDependencies.ts): Depth-first search (DFS) algorithm to detect circular dependencies in our task definition graph.
- [**topologicalOrder**](./src/topologicalOrder.ts): Sorts `names` into a topological order: a name never comes before one it waits on (`waitsOn`).

Types:

- [**AsyncDependencyQueueOptions**](./src/types/AsyncDependencyQueueOptions.ts): What a queue is made with: its tasks, how many run at once, and what it tells as they run.
- [**Decision**](./src/types/Decision.ts): What a task's turn decides before it runs: run it (with why, when that is worth telling), or skip it for the reason given.
- [**EndedState**](./src/types/EndedState.ts): The states a node ends in.
- [**IAsyncDependencyQueueOptions**](./src/types/IAsyncDependencyQueueOptions.ts): The name that {@link AsyncDependencyQueueOptions} had in version 1.
- [**QueueReport**](./src/types/QueueReport.ts): The end of a run: every task's report, and why the run was ended when it could not go on.
- [**RunControl**](./src/types/RunControl.ts): What a running task is given: `stopSignal` is aborted to ask it to stop where that is safe, and `killSignal` is aborted to say that it is being ended now.
- [**StopMode**](./src/types/StopMode.ts): How a running node may be stopped: left to end (`wait`), asked through its stop signal and ended after a time (`signal`), asked through its stop signal and left to end however long it takes (`signalAndWait`), or ended at once (`kill`).
- [**StoredTaskDefinition**](./src/types/StoredTaskDefinition.ts): A definition as the queue holds it, whichever task it is of: every task definition of the map is one.
- [**TaskDefinition**](./src/types/TaskDefinition.ts): One task of the queue: what it waits for, its work, and how it is decided, ordered and stopped.
- [**TaskDefinitions**](./src/types/TaskDefinitions.ts): A map of task definitions by name. If T is not provided, it will not be used.
- [**TaskMap**](./src/types/TaskMap.ts): The name that {@link TaskDefinitions} had in version 1.
- [**TaskReport**](./src/types/TaskReport.ts): What became of one task: its state, why, its result or what it threw, and when and how long it ran.
- [**TaskState**](./src/types/TaskState.ts): What a node is in: waiting on others, ready for a free place, running, or ended in one of the five ways.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/queue
```

## Features

- Dependency-aware task execution - a task runs only after the tasks it depends on have passed
- Priority-based scheduling - of the tasks free to start, the one with the higher priority starts first
- Configurable concurrency limit
- A failed task is a result in the report, never a rejection or a crash - the tasks that need it are not run
- Cleanup tasks that run however the others ended (`runsAfterEndOf`, `runsEvenAfterFailure`)
- Stopping a run, with a stop mode for each task (`AbortSignal`)
- Skipping a task when its turn comes, and running a task again after another one invalidated it
- Circular dependency detection that names the cycle
- Type-safe task names enforced at compile time
- No dependencies

## Usage

### Basic Example

```ts
import { AsyncDependencyQueue } from '@bemoje/queue'

const queue = new AsyncDependencyQueue({
  concurrency: 2,
  taskDefinitions: {
    install: {
      dependencies: [],
      run: async () => {
        console.log('Installing...')
      },
    },
    build: {
      dependencies: ['install'],
      run: async () => {
        console.log('Building...')
      },
    },
    test: {
      dependencies: ['build'],
      run: async () => {
        console.log('Testing...')
      },
    },
    lint: {
      dependencies: ['install'],
      run: async () => {
        console.log('Linting...')
      },
      priority: 1, // runs before 'build' if both are ready
    },
  },
})

const report = await queue.run()
// install -> lint & build (concurrent) -> test

for (const [name, taskReport] of report.taskReports) {
  console.log(name, taskReport.state) // 'passed', 'failed', 'skipped', 'not run' or 'stopped'
}
```

### A failed task

`run()` resolves when every task has ended. It does not reject when a task throws: the task's report has the state `'failed'` and what it threw (`thrownError`), the tasks that depend on it are `'not run'`, and nothing new starts. So check the report:

```ts
const report = await queue.run()
const failed = [...report.taskReports].filter(([, taskReport]) => taskReport.state === 'failed')
if (failed.length > 0 || report.fatalReason !== undefined) {
  process.exitCode = 1
}
```

With `keepGoing: true` the queue goes on with the tasks that do not need the failed one.

### Cleanup that always runs

End-to-end tests against a server that must be stopped however the tests end:

```ts
import { AsyncDependencyQueue, type QueueReport, type RunControl, type TaskDefinitions } from '@bemoje/queue'
import { build, install, runEndToEndTests, startServer, stopServer } from './lib/server'

type Step = 'install' | 'build' | 'startServer' | 'endToEndTests' | 'stopServer'

const steps: TaskDefinitions<Step> = {
  install: { dependencies: [], run: install },
  build: { dependencies: ['install'], run: build }, // runs only once install has passed
  startServer: { dependencies: ['build'], run: startServer },
  endToEndTests: {
    dependencies: ['startServer'],
    // run is given a RunControl: control.stopSignal is aborted when the run is stopped (Ctrl+C), for stopMode: 'signal'
    run: (control: RunControl) => runEndToEndTests(control.stopSignal),
    stopMode: 'signal',
  },
  // runsEvenAfterFailure: it runs even after a failure; runsAfterEndOf: it waits for the tests to end, however they ended
  stopServer: { dependencies: [], runsAfterEndOf: ['endToEndTests'], runsEvenAfterFailure: true, run: stopServer },
}

const report: QueueReport<Step> = await new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: steps }).run()
// report.taskReports: a Map from each step to its TaskReport ({ state, reason?, result?, thrownError?, durationMs?, ... })
// Tests pass: every step 'passed', and endToEndTests' result is what runEndToEndTests returned.
// Tests fail: install, build and startServer 'passed', endToEndTests 'failed' (with what it threw), stopServer 'passed'.
```

### How a run goes

- `dependencies` must have passed first; when one fails, the tasks that need it are `not run`. `runsAfterEndOf` only waits for the other task to end, however it ended. A name that is no task is refused when the queue is made; a cycle is refused, with its links, when it runs.
- Of the tasks free to start, the one with the higher `priority` starts first, then the one that became free first. At most `concurrency` run at once.
- After a failure nothing new starts but `runsEvenAfterFailure` tasks, what runs is stopped as its `stopMode` allows, and the rest is `not run`. The stop modes: `'wait'` (the default): it is awaited; `'signal'`: `control.stopSignal` is aborted, then after `stopGracePeriodMs` it is ended as `'kill'`; `'signalAndWait'`: `control.stopSignal` is aborted, and it is awaited however long it takes; `'kill'`: `control.killSignal` is aborted. A task that is still not gone `killGracePeriodMs` after it was ended is reported as `'stopped'`, and the run ends without it.
- `queue.stop(reason)` does the same from outside (for Ctrl+C). `queue.end(reason)` too, and the report's `fatalReason` then says why.
- `queue.invalidate(name, reason)` invalidates a task and every task that waits on it, so that they run again (a running one after it has stopped as its `stopMode` allows); invalidating the same task a second time ends the run.
- `decideAtTurn`, asked when a task's turn comes, may skip it (`{ skipReason }`), or say why it runs (`{ shouldRun: true, runReason }`, the running task's `reason`).
- `onStateChange` is told every change of a task's state; `queue.reportOf(name)` gives the report of one task so far, and `queue.dependentsOf(name)` what waits on it.
- A queue runs once: a second `run()` is refused.

### Circular Dependency Detection

```ts
import { findCycle, hasCircularDependencies } from '@bemoje/queue'

const tasks = { a: { dependencies: ['b'], run: async () => {} }, b: { dependencies: ['a'], run: async () => {} } }

hasCircularDependencies(tasks) // => true

// The cycle itself, in any graph: the nodes, and what each one depends on
const dependsOn: Record<string, string[]> = { a: ['b'], b: ['a'], c: [] }

findCycle(Object.keys(dependsOn), (name) => dependsOn[name] ?? []) // => ['a', 'b', 'a']
```

### The order of a run

`topologicalOrder` gives the order the queue looks at its tasks in, for showing a plan before it runs:

```ts
import { topologicalOrder } from '@bemoje/queue'

const waitsOn: Record<string, string[]> = { deploy: ['build', 'migrate'], migrate: ['build'] }

topologicalOrder(['deploy', 'notify', 'migrate', 'build'], (name) => waitsOn[name] ?? [])
// => ['notify', 'build', 'migrate', 'deploy']
```

## Upgrading from version 1

Task definitions written for version 1 work as they are, and run in the same order. `TaskMap` and `IAsyncDependencyQueueOptions` still exist, as deprecated names of `TaskDefinitions` and `AsyncDependencyQueueOptions`. What is different:

- **A task that throws.** In version 1 it was an unhandled promise rejection, which ends a Node process. Now `run()` resolves and the failure is in the report it resolves with: see "A failed task" above. Code that relied on the crash has to check the report.
- **The `queue` property is gone**, and with it the dependency on `p-queue`: the queue limits how many tasks run at once by itself.
- **A queue runs once.** A second `run()` rejects; make a new queue.
- **A dependency that is not a task** is refused when the queue is made. In version 1 it made `run()` reject.
- **The types.** `run` is `(control: RunControl) => unknown`, where it was `() => Promise<void>`, and `dependencies` is a readonly array. Both accept what version 1 accepted; code that calls `run` of a definition itself has to pass a `RunControl`.
- **`concurrency`** below 1 counts as 1, where version 1 refused it, and a fraction is rounded down.
