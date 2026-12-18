# @bemoje/tasks

A small task runner. Each task says which files it reads and writes. The runner skips a task when nothing it reads changed since its last pass, gives it only the files that need work, and orders the tasks from what they declare and from the files they share.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**decideTask**](./src/decideTask.ts): What one task has to do now. In this order: 1. No `run`: a group, nothing to do. A teardown runs, everything: it is never skipped. 2. No `inputFiles` declared: it runs, everything. 3. The run is forced or gives it arguments for its tool, or 4. it has no record entry: everything. 5. A config file is changed, new or gone against the entry: everything. Given an import graph, a config file that the graph has (one of code) is compared by the fingerprint of its closure: a change in a file it imports, directly or through others, is a change of the config. 6. A recorded output file that is not also an input is changed or gone: everything. 7. Otherwise the changed input files (new, or another hash than recorded) and the removed ones (recorded, gone): none, it is skipped. `'whole'`: everything. `'file'`: the changed files only; with only removed files it has nothing to run. A `'file'` task counts the files within the selection; a `'whole'` task cannot be narrowed, and counts all. A `'related'` task given an import graph is decided as a `'file'` task, by the fingerprint of each input file's closure instead of its hash: the file and every file it reaches through the graph, each with its hash. An input file whose closure changed, came or went is to be worked on. Without a graph it is decided as `'whole'`. Everything is the input files within the selection for a task that can be narrowed (skipped when there are none), and all of them for a `'whole'` task.
- [**defaultIgnore**](./src/defaultIgnore.ts): What a run leaves out of every task's files, unless it is given an `ignore` list of its own.
- [**defaultRecordFile**](./src/defaultRecordFile.ts): Where the record of a root is kept, from the root, unless a run is told another file.
- [**defineTask**](./src/defineTask.ts): Defines a task: checks its options and gives it as a frozen object, with the defaults filled in.
- [**entryAfterPass**](./src/entryAfterPass.ts): The record entry of a task after it passed, or after a skip. - What is kept of each input file it worked on is what `decideTask` compares: its hash, or for a `'related'` task with an import graph the fingerprint of its closure (the file and every file it reaches through the graph, each with its hash). Both are of the files as seen at its turn, except for a file its own output files name: there the hash after the run counts, so that its own rewrite does not run it again. The same goes for a config file, which is kept as `decideTask` compares it too: with an import graph that has it, the fingerprint of its closure. An input file of its own output that is gone after the run leaves. - A run on some files (`scope: 'changed'`) merges: the input files it worked on get what they are now, removed files leave, the rest stays as it was. - A run on everything replaces the entry, with only the files it worked on: when a selection narrowed it, the others were not seen with this config, so they count as new next time. - The output files are those after the run. - A skip keeps the entry, without the files it says were removed. A group leaves no entry. A teardown leaves no entry: it is not given to this function.
- [**expandGlobs**](./src/expandGlobs.ts): The files that globs from the root name: from the root with forward slashes, or absolute when outside it; sorted, each once, in the case they have on disk. Files that begin with a dot are found as any other; folders are not given. A glob without wildcards that names a folder names everything in it (`src` is `src/**`). Where the file system of the root finds a path whatever its case, so do the globs.
- [**formatPlan**](./src/formatPlan.ts): The lines that show a plan: how many tasks run and are skipped, then one line for each task, in order, with what it would do and why, then its notes, the tasks that may run again in one line, and a `warning:` line for each task that runs before tasks that each write what it reads. A refused plan gives why instead.
- [**formatRunReport**](./src/formatRunReport.ts): The lines that sum up a run: the tasks of each state, in the order passed, skipped, failed, stopped, not run, with the first line of why each failed; then what ran again in each later round and what the round before wrote, why the run was ended or stopped, and what was left running. A refused run gives why instead.
- [**hashFile**](./src/hashFile.ts): The SHA-256 of a file's content, in hex.
- [**hashTaskFiles**](./src/hashTaskFiles.ts): Finds the files of a task as its globs name them now, and hashes each. Its output files are those of `fixable` too, with fix on or off, so that a pass with one counts with the other. Given an import graph, also the files that its config files import, directly or through others, and for a `'related'` task those that its input files import (`importedFileHashes`); one of those that is not on disk is left out, and so is one of its input or config files.
- [**isSelected**](./src/isSelected.ts): Whether a file is in the selection of a run: a glob of the selection matches it or a folder above it, and none with a leading `!` does. No selection selects every file; one of excluding globs only, every file they do not exclude.
- [**planRun**](./src/planRun.ts): Works out a run before it starts, from the files as they are now: the tasks in it, their order, why the run would be refused, and what each task would do.
- [**readTaskRecord**](./src/readTaskRecord.ts): Reads the record of a root. A file that is missing, is not JSON or is of another version counts as empty; an entry whose shape does not fit is dropped.
- [**runTasks**](./src/runTasks.ts): Runs the tasks named, and every task they reach, each decided at its turn from the files as they are then.
- [**writeTaskRecord**](./src/writeTaskRecord.ts): Writes the record of a root whole: to a file beside it, then renamed over it, so that a run that dies leaves either the old record or the new one.

<!-- EXPORTS_END -->

## A task

`defineTask(options)` checks the options and gives a frozen `Task`. Other tasks refer to it by value.

| Option           | Meaning                                                                                                                                                                                                                                  | Default   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `name`           | Unique in a run, without whitespace: the key of its record entry, and what the plan and the log show.                                                                                                                                    | required  |
| `alias`          | A shorter name, for a command line that has a command for the task.                                                                                                                                                                      | none      |
| `summary`        | One line, for a list of tasks and help.                                                                                                                                                                                                  | none      |
| `description`    | What more there is to say: one line, or a list of them.                                                                                                                                                                                  | none      |
| `run(context)`   | The work. It fails by throwing. A task without `run` is a group: it passes when what it depends on passed.                                                                                                                               | none      |
| `dependsOn`      | Tasks that must have passed (or been skipped) before it starts.                                                                                                                                                                          | none      |
| `teardown`       | Tasks that always run after it (see [Teardown](#teardown)).                                                                                                                                                                              | none      |
| `after`          | Tasks it starts after, however they ended, when they are in the run. It does not bring them into the run.                                                                                                                                | none      |
| `inputFiles`     | The files it works on: globs from the root, or a function of `{ root }` that gives them. A leading `!` excludes. A task that declares none always runs.                                                                                  | none      |
| `configFiles`    | The files that decide how it works (a tool's config, the lock file). A change in one means everything is worked on again.                                                                                                                | none      |
| `outputFiles`    | The files it writes. A task that edits in place lists them in `inputFiles` too.                                                                                                                                                          | none      |
| `granularity`    | How its result depends on its input files: `'file'`, `'related'` or `'whole'` (see [Changed files](#changed-files)).                                                                                                                     | `'whole'` |
| `isSafeToKill`   | When the run stops, it is not waited for beyond a short grace period.                                                                                                                                                                    | false     |
| `timeoutMs`      | Past it the task has failed. Also the most a stopping run waits for it.                                                                                                                                                                  | none      |
| `emptyBeforeRun` | Folders, inside the root, removed before the run is planned when the task is named for the run.                                                                                                                                          | none      |
| `fixable`        | It can repair what it checks. In a run with `isFix` it is given `isFix`, also writes `fixable.outputFiles`, also starts after `fixable.after` (as `after`), and is not safe to kill. `fixable: {}`: it repairs, and writes nothing more. | none      |

Globs are always from the root of the run. A path outside the root is absolute. A glob without wildcards that names a folder means everything in it (`src` is `src/**`). Where the file system finds a path whatever its case (Windows, macOS), so do the globs, the selection and the import graph, and each file is kept once, in the case it has on disk. The run has an `ignore` list of its own, by default `node_modules` and `.git`; the record file is never among a task's files. A glob of `inputFiles` or `configFiles` that matches no file is noted in the plan: it may be a file that a task of the run is about to write, or a typo.

`run` is given a context:

- `files`: the files to work on, from the root, with forward slashes. A removed file is never among them.
- `isEverything`: `files` is every input file of the task, so a tool may be run with no list of files (a list of 1500 files makes a command line that is too long).
- `changedFiles`: its input files that are new or changed since its last pass (for a `'related'` task: of which the file or something it imports changed). `removedFiles`: its input files of the last pass that are gone.
- `isFix`: the run has `isFix` and the task is fixable: it repairs instead of checking.
- `isForced`: the run is forced. In a later round of the same run it is false.
- `selection`, `root`, `stopSignal` (aborted when the run stops or the task takes longer than its `timeoutMs`).
- `log`: `log.log(message)`, `log.error(message)` and `log.line(line, stream)`, each line printed with `[<task name>]:` in front. The run's `formatPrefix(name)` option gives that prefix instead, for one that is styled (a coloured name). The run prints two lines of its own for each task it runs, with the same prefix: `started`, then `passed in 1.5 s`, or on stderr `failed after 1.5 s` or `stopped after 1.5 s`.

## The record

The record is one JSON file, `.cache/tasks/record.json` under the root by default:

```json
{
  "version": 2,
  "passed": {
    "eslint-check": {
      "passedAtMs": 1795788495979,
      "configFileHashes": { "eslint.config.mjs": "45e9..." },
      "inputFileHashes": { "libs/string/src/strRepeat.ts": "a3b1..." },
      "outputFileHashes": {}
    }
  }
}
```

For each task that passed, it keeps the SHA-256 of each input file it worked on, of its config files and of its output files. For a `'related'` task run with an import graph, it keeps for each input file the fingerprint of its closure instead: the SHA-256 of the file and of every file it reaches through imports, each with its path. It is written whole after every pass, so a run that dies keeps what passed. A failure, or a task that returns after it was asked to stop, leaves its entry as it was. A group and a teardown leave no entry. A file of another version counts as empty. A pass counts with `isFix` on or off: the output files kept are those of `fixable` too in both.

## Changed files

At its turn, never earlier (a task before it may have written its files), a task is decided against its record entry. It runs everything when it declares no input files, when the run is forced, when it has no entry, when a config file changed, or when an output file it wrote (that is not also an input) changed or is gone. Otherwise:

- `'file'`: the result for a file depends on that file alone. It works on the changed files only. When files were only removed, there is nothing to run, and the entry just loses them.
- `'related'`: the result for a file depends on what it imports. The run is given an import graph (a map from a file to the files it imports, in any form: it is made from the root, with forward slashes and the case on disk), and each input file is compared by the fingerprint of its closure: the file and every file it reaches through imports. It works on the input files whose closure changed: the file changed, a file it reaches changed, came or went, or it imports something else now. Without a graph it is run as `'whole'`.
- `'whole'`: any change means all of it.

Nothing changed: the task is skipped. A task is only ever skipped for files in a state that a passed run handled: with this config, these files and, for `'related'`, exactly what they reach.

## The selection

A run can be narrowed to globs from the root (`libs/string/**`). A file is selected when a glob matches it or a folder above it. A glob of the selection that matches no file refuses the run. A `'file'` or `'related'` task works on its input files within the selection. A `'whole'` task cannot be narrowed: it counts every change, also outside the selection, and runs on everything, and the plan says so. A narrowed run keeps the record per file, so a full run later still does the work that the narrowed run left out.

## Order

- A task starts after what it depends on has passed.
- A task that writes a file another reads goes first. This is found when the run is planned, from the files on disk. Where the folder that an output glob writes in is not there yet, or is empty, the writer also goes first when a glob of the reader could match a file in it.
- Where `dependsOn`, `teardown` or `after` (with `isFix`, also `fixable.after`) already orders two tasks, in either direction, nothing is added. A reader declared before a writer runs again when the writer wrote what it reads: in a next round of the same run, with every task that comes after it, each decided by the record. So a run that passes leaves no task that has not seen the files as they are at its end. Still stale after 3 such rounds, the tasks undo each other: the run is ended, naming them and the files. The plan names the tasks that may run again, the summary what ran again and after which write. This is how fixers are chained: `prettier` names `eslint` in its `fixable.after`.
- Two tasks that each write what the other reads, and that nothing declares the order of, run one after the other: in the order the other edges and the teardowns give them, else as they are named, unless that makes a cycle. The second runs however the first ended. The first reads what the second may write, so it may run again in a next round, as a reader declared before a writer does. The plan warns of each task put before such tasks: if it must come last, declare the order with `dependsOn` or `after`.
- A run is refused when two tasks have one name, or when there is a cycle (its links are named).
- When a task passed and wrote a file that a task which has passed, was skipped or is running reads, and nothing declared puts that reader first, the reader runs again on what changed. A task that would run again a second time ends the run, and so does one that would run again after a teardown of what it needs has started: declare the order with `dependsOn`.
- What a task's run may have written, also without declaring it, is hashed again before the next task's turn.
- Tasks with no order between them run together, `concurrency` at a time (4 by default).

## Failure and stopping

A task that fails stops the run: nothing new starts but teardowns, and what waited is not run. The same happens when the run's `stopSignal` is aborted (Ctrl+C). The `stopSignal` of every running task is aborted then. A task that returns after its `stopSignal` was aborted has not done all its work: it is reported as stopped, and its entry stays as it was. A task whose turn comes while the run stops does not start its `run`. A task that `isSafeToKill` is let go after a short grace period; any other is waited for, at most its `timeoutMs`. The report names every task whose `run`, or whose decision, was let go before it ended, so the caller can end the process.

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
