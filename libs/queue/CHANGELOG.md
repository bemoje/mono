# @bemoje/queue

## 5.0.1

### Patch Changes

- 43f44c4: Giving up on a task that does not stop clears its other pending timers, so none keeps the process alive after `run()` has resolved.

## 5.0.0

### Major Changes

- 0bf7a98: Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

  Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- 4324073: `fatalReason` says `Unknown error occurred.` where `onStateChange` throws something with no text: `null`, `undefined` and `''`. The package now depends on `@bemoje/fn`.
- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [0bf7a98]
  - @bemoje/fn@4.0.0

## 4.0.3

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 4.0.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.

## 4.0.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.0.0

### Major Changes

- 7992897: Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

  - **Removed:** the subpath `@bemoje/queue/types`. Each of its types has a subpath of its own: `import type { TaskDefinition } from '@bemoje/queue/TaskDefinition'`. Importing from `@bemoje/queue` is as before.

## 3.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

### Patch Changes

- 4e5e55c: `AsyncDependencyQueue`: `onStateChange` can call `stop()`, `end()` and `invalidate()` on the queue it is told by.

  - After such a call, the queue starts nothing that it took to be free to start before the call. It started the rest of the tasks it had lined up, so a task could run after `stop()`, after `run()` had resolved (while the report said it was not run), or before a dependency that had just been invalidated had run again.
  - The same holds when `onStateChange` throws: the run ends, and no further task starts.

- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.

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
