# @bemoje/tasks

A small task runner. Each task says which files it reads and writes. The runner skips a task when nothing it reads changed since its last pass, gives it only the files that need work, and orders the tasks from what they declare and from the files they share.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->
<!-- EXPORTS_END -->

## A task

`defineTask(options)` checks the options and gives a frozen `Task`. Other tasks refer to it by value.

| Option           | Meaning                                                                                                                                                 | Default   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `name`           | Unique in a run, without whitespace: the key of its record entry, and what the plan and the log show.                                                   | required  |
| `description`    | One line, for the plan and help.                                                                                                                        | none      |
| `run(context)`   | The work. It fails by throwing. A task without `run` is a group: it passes when what it depends on passed.                                              | none      |
| `dependsOn`      | Tasks that must have passed (or been skipped) before it starts.                                                                                         | none      |
| `teardown`       | Tasks that always run after it (see [Teardown](#teardown)).                                                                                             | none      |
| `inputFiles`     | The files it works on: globs from the root, or a function of `{ root }` that gives them. A leading `!` excludes. A task that declares none always runs. | none      |
| `configFiles`    | The files that decide how it works (a tool's config, the lock file). A change in one means everything is worked on again.                               | none      |
| `outputFiles`    | The files it writes. A task that edits in place lists them in `inputFiles` too.                                                                         | none      |
| `granularity`    | How its result depends on its input files: `'file'`, `'related'` or `'whole'` (see [Changed files](#changed-files)).                                    | `'whole'` |
| `isSafeToKill`   | When the run stops, it is not waited for beyond a short grace period.                                                                                   | false     |
| `timeoutMs`      | Past it the task has failed. Also the most a stopping run waits for it.                                                                                 | none      |
| `emptyBeforeRun` | Folders, inside the root, removed before the run is planned when the task is named for the run.                                                         | none      |

Globs are always from the root of the run. A path outside the root is absolute. The run has an `ignore` list of its own, by default `node_modules` and `.git`.

`run` is given a context:

- `files`: the files to work on, from the root, with forward slashes. A removed file is never among them.
- `isEverything`: `files` is every input file of the task, so a tool may be run with no list of files (a list of 1500 files makes a command line that is too long).
- `changedFiles`: what it reads that is new or changed since its last pass. `removedFiles`: its input files of the last pass that are gone.
- `selection`, `root`, `stopSignal` (aborted when the run stops or the task takes longer than its `timeoutMs`).
- `log`: `log.log(message)`, `log.error(message)` and `log.line(line, stream)`, each line printed with `[<task name>]:` in front.

## The record

The record is one JSON file, `.cache/tasks/record.json` under the root by default. For each task that passed, it keeps the SHA-256 of every file the task read, of its config files and of its output files. It is written whole after every pass (to a file beside it, then renamed), so a run that dies keeps what passed. A failure leaves a task's entry as it was. A group and a teardown leave no entry.

## Changed files

At its turn, never earlier (a task before it may have written its files), a task is decided against its record entry. It runs everything when it declares no input files, when the run is forced, when it has no entry, when a config file changed, or when an output file it wrote (that is not also an input) changed or is gone. Otherwise:

- `'file'`: the result for a file depends on that file alone. It works on the changed files only. When files were only removed, there is nothing to run, and the entry just loses them.
- `'related'`: the result for a file depends on what it imports. The run is given an import graph (a map from a file to the files it imports), and a task reads its input files and every file they import, directly or through others. It works on its input files that a change affects: the changed files, and every file that imports one of them. A file it read that is gone from disk means everything. Without a graph it is run as `'whole'`.
- `'whole'`: any change means all of it.

Nothing changed: the task is skipped.

## The selection

A run can be narrowed to globs from the root (`libs/string/**`). A file is selected when a glob matches it or a folder above it. A `'file'` or `'related'` task works on its input files within the selection. A `'whole'` task cannot be narrowed: it runs on everything, and the plan says so. A narrowed run keeps the record per file, so a full run later still does the work that the narrowed run left out.

## Order

- A task starts after what it depends on has passed.
- A task that writes a file another reads goes first. This is found when the run is planned, from the files on disk.
- Where `dependsOn` or `teardown` already orders two tasks, in either direction, nothing is added. A reader declared before a writer sees the change at its next run. This is how fixers are chained: `eslint-fix`, then `prettier-fix`, which depends on it.
- A run is refused when two tasks have one name, when there is a cycle (its links are named), or when two tasks each write what the other reads and nothing declares their order.
- When a task passed and wrote a file that a task which has passed, was skipped or is running reads, and nothing declared puts that reader first, the reader runs again on what changed. A task that would run again a second time ends the run.
- Tasks with no order between them run together, `concurrency` at a time (4 by default).

## Failure and stopping

A task that fails stops the run: nothing new starts but teardowns, and what waited is not run. The same happens when the run's `stopSignal` is aborted (Ctrl+C). The `stopSignal` of every running task is aborted then. A task that `isSafeToKill` is let go after a short grace period; any other is waited for, at most its `timeoutMs`. The report names every task whose `run` was let go before it ended, so the caller can end the process.

## Teardown

`teardown: [stopServer]` makes `stopServer` a teardown of the task. It runs after that task, and after everything in the run that comes after that task, however they ended, also while the run stops. It runs only when the task that names it started. Otherwise it is skipped, unless another task depends on it: then it is an ordinary dependency. The record never skips a teardown. A teardown that fails makes the run fail, and the other teardowns still run.

## Example: a gate

```ts
import { defineTask } from '@bemoje/tasks/defineTask'
import { formatPlan } from '@bemoje/tasks/formatPlan'
import { formatRunReport } from '@bemoje/tasks/formatRunReport'
import { runTasks } from '@bemoje/tasks/runTasks'

// exec(command): runs a command, and throws when it fails
const install = defineTask({
  name: 'install',
  inputFiles: ['package.json', '{apps,libs}/*/package.json'],
  outputFiles: ['yarn.lock'],
  run: () => exec('yarn install'),
})
const lint = defineTask({
  name: 'eslint-check',
  dependsOn: [install],
  inputFiles: ['{apps,libs}/*/src/**/*.ts'],
  configFiles: ['eslint.config.mjs', 'yarn.lock'],
  granularity: 'file',
  run: ({ files, isEverything }) => exec(`yarn eslint-check ${isEverything ? '.' : files.join(' ')}`),
})
const typecheck = defineTask({
  name: 'typecheck',
  dependsOn: [install],
  inputFiles: ['{apps,libs}/*/src/**/*.ts'],
  configFiles: ['tsconfig.json', 'yarn.lock'],
  run: () => exec('yarn typecheck'),
})
const prepush = defineTask({ name: 'prepush', dependsOn: [lint, typecheck] })

const controller = new AbortController()
process.once('SIGINT', () => controller.abort())
const report = await runTasks({
  root: process.cwd(),
  tasks: [prepush],
  selection: process.argv.slice(2),
  stopSignal: controller.signal,
  onPlan: (plan) => console.log(formatPlan(plan).join('\n')),
})
console.log(formatRunReport(report).join('\n'))
process.exitCode = report.isPassed ? 0 : 1
```

To see the plan alone, `planRun` takes the same options and runs nothing.
