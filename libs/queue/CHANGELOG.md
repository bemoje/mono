# @bemoje/queue

## 2.0.1

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 2.0.0

### Major Changes

- 254390b: `AsyncDependencyQueue` now reports what became of every task, and can be stopped.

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

## 1.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 1.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Internal refactoring only: callbacks that do nothing but return a value are written as arrow functions without a body. No change in behaviour or in the API.

## 1.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
