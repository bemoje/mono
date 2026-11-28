# tools/tasks: a typed task runner

It runs plain typed functions by name from the command line, each with its own command-line arguments and help. One command can name several tasks; the runner puts them and every task they depend on in the right order, runs each once, and skips what is already up to date. It knows nothing of the repository it is in and adds no package: copy the folder.

```
node --import tsx tools/tasks/cli.ts [runner flags] build.ts deploy.ts 1.2 eu us --force migrate.ts latest
```

1. It takes one command line naming several tasks, each followed by its own command-line arguments (here: `build`; `deploy` of version 1.2 to the regions eu and us; `migrate` to the latest schema).
2. It finds every task they depend on and puts them all in one order before anything starts.
3. It says what it is going to do and why (the plan).
4. It runs each task in a worker thread of its own, at most so many at once.
5. It skips what is already up to date: a run after a failure goes on from the failure, and a run after a change runs only the tasks the change affects. For this it keeps a run record, a file of every task that passed with the hashes of the files it read and wrote and the fingerprints of the states it read and changed (see "Only what is needed" below).
6. It decides all this from facts each task states of itself: what it reads, what it writes or changes, and how it may be stopped (see "What a task says of itself").

## A task

All the logic is in a plain exported function, in a file named as the function. Its parameters are fixed: each positional argument is a required parameter, a variadic one (a list) is an array, and the options come last as one object. It works the same whoever calls it, a task or any other code.

```ts
// lib/deploy.ts: all the logic, in a plain function that anything may call
export async function deploy(version: string, regions: string[], options: { force: boolean }): Promise<string> {
  // Upload dist/ as `version` to each region; `force` replaces a version already deployed there
  return `${version} deployed to ${regions.join(', ')}`
}
```

The task lives in a file of its own, under the same name, and only declares. Its parser turns the command-line arguments into `run`'s parameters, and `run` imports the function only when the task runs, so that the runner can load every task file quickly:

```ts
// tasks/deploy.ts
import { defineTask, plainParser } from '../tools/tasks'
import { build } from './build'
import { migrate } from './migrate'
import { test } from './test'

export const deploy = defineTask(import.meta.url, {
  description: 'Deploy a version of the app to some regions',
  // How the command-line arguments after deploy.ts become run's parameters: 1.2 eu us --force
  parser: plainParser({
    positionals: [
      { name: 'version', description: 'The version to deploy, such as 1.2' },
      { name: 'regions', isVariadic: true, description: 'The regions to deploy to, such as eu us' },
    ],
    options: { force: { valueType: 'boolean', description: 'Replace a version already deployed there' } },
  }),
  run: async (version: string, regions: string[], options: { force: boolean }) =>
    (await import('../lib/deploy')).deploy(version, regions, options),
  dependsOn: (dependency) => [
    build, // a plain dependency: build runs first, with no arguments
    test,
    // a dependency with arguments made from deploy's own: the database is migrated to this version first
    dependency(migrate, { taskArguments: (version: string) => [version, {}] }),
  ],
})
```

The parameter types of `run` and of `taskArguments` are written out here; in your editor they are inferred from the parser. The `{}` in `[version, {}]` is migrate's options object, which is empty because migrate has no options.

```ts
// tasks/build.ts
import { defineTask } from '../tools/tasks'

export const build = defineTask(import.meta.url, {
  description: 'Compile src/ into dist/',
  run: async () => (await import('../lib/build')).build(),
  inputFiles: ['src/**/*.ts'], // the files it reads beyond its own imports: a change to one runs it again
  outputFiles: ['dist/**/*.js'], // the files it makes: when one is changed or deleted, it runs again
})
```

```
node --import tsx tools/tasks/cli.ts deploy.ts 1.2 eu us --force
```

This deploys version 1.2 to the regions eu and us, after `build`, `test` and `migrate 1.2` have passed.

### Typing

- `run`'s parameters come from the parser alone: a `run` with other parameters does not compile.
- A dependency's arguments (`dependency(task, { taskArguments })`) are checked against that task's parameters, and `taskArguments` and `onlyWhen` are given the dependent's own arguments.
- Arguments and results are plain data (strings, numbers, booleans, null, undefined, arrays and plain objects), because they are copied to and from a worker thread: a task that returns a `Date` does not compile.
- `call(task, ...taskArguments)` is checked like a call of the function, and a run from TypeScript gives back each result with its task's type.
- `inputFiles` and `outputFiles` written as functions are given `run`'s parameters; `reportStateChange(state, change)` and the judgement of `whenChanged(state, isRelevant)` are checked against the state's `Change`, which is plain data.

Where data crosses from one thread to another the compiler cannot follow it. The tool does that in one place for each crossing, each checking what can be checked there: the arguments in a worker (`areArgumentsOfTask`, worker.ts), a result coming back (`isResultOfCall`, runner.ts), a `Command`'s parse read as its action's parameters (`isActionArguments`, commandParser.ts), the plain parser's parse read as its spec's type (`isPlainParserArguments`, parser.ts), the list of call outcomes (`isCallOutcomes`, runner.ts), and a reported change of a state read as the state's `Change` (`isChangeOfThisState`, defineState.ts). There is no `any` and no cast.

## What a task says of itself

A task states facts about itself; the runner decides what follows from them. A field says what the task reads, what it writes or changes, and how it behaves when it is asked to stop. No field tells the runner whether to run, in what order, or how to stop: whoever reads a task file needs to know the task, not the runner. `isDestructive` is the model: the task says "I destroy something", and the runner decides that it runs only when it is named.

| Field | The fact it states | Default |
| --- | --- | --- |
| `description` | One line on what it does, for the help and the plan. | required |
| `parser` | How its command-line arguments become `run`'s parameters: `plainParser`, `cliCommandParser` (for a `@bemoje/cli` Command), or any object with `parse` and `help`. | it takes no arguments |
| `run` | Calls the function with the parsed arguments; what it returns is the task's result. | required |
| `dependsOn` | The tasks whose results it needs, which must have passed before it starts: `[build]` (each with no arguments), or `(dependency) => [dependency(migrate, { taskArguments, onlyWhen })]` for one with arguments; `onlyWhen` is a condition, and the dependency holds only when it returns true. | nothing |
| `inputFiles` | The files it reads beyond its own imports, as globs relative to the root: a list, or a function of its arguments giving the list (see "File lists by argument"). | none |
| `outputFiles` | The files it writes, the same way. A task that edits files in place (a formatter, a fixer) lists them in both, and its own edit does not make it run again. | none |
| `readsWholeRepository` | It reads every file of the repository (a linter, a formatter's check, a search for unused code). See "The whole repository". | false |
| `readsState` | The states it reads: things that are not files, such as a local database or a web service. See "State". | none |
| `changesState` | The states it changes. | none |
| `isDestructive` | It destroys something. | false |
| `listensToStopSignal` | It looks at `taskStopSignal()` and ends itself soon after the signal fires. | false |
| `isSafeToKill` | Ending it at once, wherever it is, leaves nothing broken: no half-written file, no change half made. | false |
| `metadata` | Anything a repository's own runner reads of its tasks (see `readMetadata` below). | none |
| `runsBefore`, `runsAfter`, `runsAfterEvenOnFailure` | Hooks, which are orders about sequence rather than facts: this task runs before the tasks listed, after they passed, or after they ended however they ended (also when the run is stopped). | none |

A list of tasks may be written as a function (`runsAfter: () => [deploy]`), for two task files that import each other.

What the runner does with the facts:

- A task is skipped when nothing it reads has changed since its last pass and what it wrote or changed is still as it left it (see "Only what is needed"). A task that reads or changes a state that cannot be checked is never skipped.
- A task that writes a file, or changes a state, runs before every task of the run that reads it. A task that writes files runs before every task of the run that reads the whole repository.
- A destructive task runs only when it is named on the command line, never because another task depends on it.
- When the run is stopped (a failure, Ctrl+C), each running task is stopped as its two stop facts allow:

| `listensToStopSignal` | `isSafeToKill` | When the run is stopped |
| --- | --- | --- |
| false | false | It is waited for, however long it takes. |
| true | true | It is given the stop signal, and is ended if it has not finished within the grace period (10 seconds). |
| false | true | It is ended at once. |
| true | false | It is given the stop signal and waited for, however long it takes: it stops where it is safe, and finishes what it holds. |

## State

A state is something a task reads or changes that is not a file: a table of a local database, a search index on this machine, a production web site, what a web service publishes. A task names it in `readsState` or `changesState`. The state is defined in a file of its own, which every task that reads or changes it imports, so that those tasks do not import each other, the compiler holds both sides to one type, and the runner knows the link before anything starts.

`defineState<Change>(name, kind)` defines one. Its name is unique in a run: two different states of one name are refused before anything starts. `Change` is the type of what a task that changes it may report of a change, plain data (a report crosses from a worker thread to the runner). The kind says how the runner can know whether the state changed, which is a fact about the state, not about a task:

1. **With a fingerprint** (`fingerprint: () => string | Promise<string>`): a function that gives a short text that differs when the state differs. The runner takes it, in its own process, when a task that reads the state comes to its turn: a fingerprint different from the one at that task's last pass runs it. It takes it again after a task that changes the state has passed, and keeps it in the run record: when the state no longer has that fingerprint at a later run, what the task made is gone, and it runs again. A function that throws fails the task whose turn it is, with the state's name in the message.
2. **Changed only by this repository's tasks** (`isChangedOnlyByTasks: true`): the runner cannot look at it, but it knows every change, because only tasks make them. Only tasks that keep the same run record count. A change by hand, or by a task of a runner with another run record, is not seen; define such a state with a fingerprint, or as one that cannot be checked. A task that reads it runs when a task that changes it has run since its own last pass: one that passed, and also one that failed, was stopped or whose process was ended, since it may have changed the state half way. A task that changes it is skipped by its input hash like any other, so a task that must run again when another task changed the state (a seed after a task that empties the database) also reads it (with `whenChanged` when only some changes matter to it).
3. **Neither** (no kind given, the default and the safe one): anything may change it and nothing can tell. A task that reads or changes it is never skipped, and the plan says why: `cannot check state: rates.published`.

A task that changes a state and passes is taken to have changed it. While it runs it may say what it did, with `reportStateChange(state, change)`: the compiler checks the data against the state's `Change`. A task that reads a state that only tasks change may judge those reports, with `whenChanged(state, isRelevant)` in place of the state: the state then counts as changed for it only when `isRelevant` says yes of at least one change reported since its last pass. A pass of a changing task that reported nothing leaves nothing to judge, and counts. For a state with a fingerprint, the fingerprint decides and no judgement is asked: it also sees the changes that no task reported. A report of a state that the running task does not list in `changesState` ends the run, saying what to declare.

A task that changes a state runs before every task of the run that reads it, and the plan shows the link as `after seedDatabase (database.local)`. Two tasks that each change what the other reads are a cycle, refused before anything starts.

### A state with a fingerprint: the local database

```ts
// state/localDatabase.ts
import { defineState } from '../tools/tasks'
import { readSeedRecord } from '../lib/database'

/**
 * The local development database. Seeding it writes a seed record into it (a version and the time it was seeded), so
 * the record differs whenever the database was seeded again or replaced by a copy from elsewhere.
 */
export const localDatabase = defineState<{ seededTableNames: string[] }>('database.local', {
  fingerprint: async (): Promise<string> => (await readSeedRecord()) ?? 'never seeded',
})
```

```ts
// tasks/seedDatabase.ts
import { defineTask } from '../tools/tasks'
import { localDatabase } from '../state/localDatabase'

export const seedDatabase = defineTask(import.meta.url, {
  description: 'Fill the local database with the test data of data/seed/',
  run: async () => (await import('../lib/seedDatabase')).seedDatabase(),
  inputFiles: ['data/seed/**/*.json'],
  changesState: [localDatabase],
})
```

```ts
// lib/seedDatabase.ts
import { reportStateChange } from '../tools/tasks'
import { localDatabase } from '../state/localDatabase'
import { writeSeedData } from './database'

/** Writes the test data into the local database, and says which tables it filled. */
export async function seedDatabase(): Promise<void> {
  const seededTableNames: string[] = await writeSeedData('data/seed')
  reportStateChange(localDatabase, { seededTableNames })
}
```

```ts
// tasks/exportFixtures.ts
import { defineTask } from '../tools/tasks'
import { localDatabase } from '../state/localDatabase'

export const exportFixtures = defineTask(import.meta.url, {
  description: 'Write the fixtures of the tests from the local database',
  run: async () => (await import('../lib/exportFixtures')).exportFixtures(),
  readsState: [localDatabase],
  outputFiles: ['tests/fixtures/*.json'],
})
```

`exportFixtures` runs after `seedDatabase` whenever both are in the run, and on its own whenever the database was seeded again, by a task or by hand, since its last pass. `seedDatabase` runs again when its data changed, or when the database no longer has the seed record it left (someone dropped the database).

### A state that only tasks change: the local search index

```ts
// state/searchIndex.ts
import { defineState } from '../tools/tasks'

/**
 * The search index of the documentation, kept by the search server on this machine. Only the task indexDocs writes
 * to it, so the runner knows every change; a change is reported with how many pages were indexed again.
 */
export const searchIndex = defineState<{ reindexedPageCount: number }>('search.docs', {
  isChangedOnlyByTasks: true,
})
```

```ts
// tasks/indexDocs.ts
import { defineTask } from '../tools/tasks'
import { searchIndex } from '../state/searchIndex'

export const indexDocs = defineTask(import.meta.url, {
  description: 'Index the pages of docs/ in the local search server',
  run: async () => (await import('../lib/indexDocs')).indexDocs(),
  inputFiles: ['docs/**/*.md'],
  changesState: [searchIndex],
})
```

```ts
// tasks/checkSearchResults.ts
import { defineTask, whenChanged } from '../tools/tasks'
import { searchIndex } from '../state/searchIndex'

export const checkSearchResults = defineTask(import.meta.url, {
  description: 'Check that the usual searches still find the pages they should',
  run: async () => (await import('../lib/checkSearchResults')).checkSearchResults(),
  inputFiles: ['docs/search-expectations.json'],
  // A pass of indexDocs that indexed no page again leaves the results as they were
  readsState: [
    whenChanged(searchIndex, (change: { reindexedPageCount: number }) => change.reindexedPageCount > 0),
  ],
})
```

The function of `indexDocs` ends with `reportStateChange(searchIndex, { reindexedPageCount })`. `checkSearchResults` is skipped while its own files are unchanged and no pass of `indexDocs` since its last pass reported a page indexed again.

### A state that cannot be checked: the production site

```ts
// state/productionSite.ts
import { defineState } from '../tools/tasks'

/** The web site the customers use. Anyone with access may change it, and nothing here can tell when. */
export const productionSite = defineState('site.production')
```

```ts
// tasks/checkProductionLinks.ts
import { defineTask } from '../tools/tasks'
import { productionSite } from '../state/productionSite'

export const checkProductionLinks = defineTask(import.meta.url, {
  description: 'Follow every link of the production site, and fail on one that is broken',
  run: async () => (await import('../lib/checkProductionLinks')).checkProductionLinks(),
  readsState: [productionSite],
})
```

When the `deploy` task above lists `changesState: [productionSite]`, it comes before `checkProductionLinks` in a run that has both, and both run every time they are asked for: the plan says `cannot check state: site.production`.

## The whole repository

`readsWholeRepository: true` makes the working tree, as git sees it, one of the task's inputs: the commit checked out and, for every file that differs from it or that git does not track (and does not ignore), its path, its status and the hash of its content. It costs about a tenth of a second on a repository of four thousand files, and it is taken again only after a task of the run that writes files has passed. A check over everything is then skipped when nothing changed under it, and a run after a failure goes on from the failure for those checks too.

- Files that git ignores are not covered. A check that also reads files git ignores (generated files a lint rule reads, for one) lists those in `inputFiles`. The installed packages are among them: the lock file the repository commits says which versions to install, not which are installed, so a check whose verdict depends on them lists the file its package manager writes at every install (`node_modules/.pnpm/lock.yaml` for pnpm, `node_modules/.package-lock.json` for npm).
- A submodule, or a repository of its own inside this one, is covered by its own fingerprint, taken the same way. The run record is left out, where git does not ignore it: the runner writes it after every pass.
- Every task of the run that writes files runs before a task that reads the whole repository, a formatter that writes too before a check that writes nothing. Two tasks that both read the whole repository and write files (two fixers) are not ordered by it: each would have to come first. Order them by hand, with `dependsOn`. Nor is a task that writes files and is declared to come after the reader (a build that depends on the lint check): the declaration stands, and what it wrote is in the reader's fingerprint at its next run.
- Outside a git checkout, or where git cannot be started, the fingerprint cannot be made: the task is then never skipped, and the plan says why.

```ts
// tasks/checkLint.ts
import { defineTask } from '../tools/tasks'

export const checkLint = defineTask(import.meta.url, {
  description: 'Lint every file of the repository',
  run: async () => (await import('../lib/checkLint')).checkLint(),
  readsWholeRepository: true,
  // Git ignores both: the schema the lint rules read is generated, and the lock file pnpm writes at every install
  // says which versions of ESLint and its plugins are installed
  inputFiles: ['generated/schema.json', 'node_modules/.pnpm/lock.yaml'],
  // It hands the stop signal to ESLint, and writes nothing but ESLint's own cache
  listensToStopSignal: true,
  isSafeToKill: true,
})
```

A formatter that writes reads the whole repository too, and lists the files it may rewrite in `outputFiles`. It then runs before the lint check of the same run, and its own rewrite does not make it run again: the runner takes the repository's fingerprint again after its pass.

```ts
// tasks/formatCode.ts
import { defineTask } from '../tools/tasks'

export const formatCode = defineTask(import.meta.url, {
  description: 'Format the code and the docs in place with Prettier',
  run: async () => (await import('../lib/formatCode')).formatCode(),
  readsWholeRepository: true,
  outputFiles: ['src/**/*.ts', 'docs/**/*.md'],
  // It hands the stop signal to Prettier, but ended at once it could leave a file half written
  listensToStopSignal: true,
})
```

## File lists by argument

`inputFiles` and `outputFiles` may be a function of the task's arguments, its parameters typed as `run`'s, giving the globs. A task whose files depend on what it is asked to do then reads and writes only its own: a change to another argument's files does not run it, and a reader of one argument's output comes after that argument alone.

```ts
// tasks/renderReport.ts
import { defineTask, plainParser } from '../tools/tasks'

export const renderReport = defineTask(import.meta.url, {
  description: 'Render the report of one month, such as 2026-11',
  parser: plainParser({ positionals: [{ name: 'month', description: 'The month, as 2026-11' }] }),
  run: async (month: string) => (await import('../lib/renderReport')).renderReport(month),
  inputFiles: (month: string) => [`data/bookings/${month}/*.csv`],
  outputFiles: (month: string) => [`reports/${month}.pdf`],
})
```

Whether to give a task a parameter, or to make a few small tasks that each call one function with a fixed argument, is a judgement for each case; the runner supports both.

## The command line

The command line is split wherever an argument is the file name of a task in the task folders (`--tasks`, by default `tasks`); each part goes to its task's parser. A lone `--` between two tasks is ignored. `-h` after a task shows that task's help, and before any task the runner's own. Nothing runs while any part has an error or asks for help: the errors of every part are shown together, each with its usage.

The runner's flags come before the first task file name and a task's own options after it, so the runner's `--force` and a task's own `--force` (`deploy.ts 1.2 eu us --force`) never meet: in `--force build.ts deploy.ts 1.2 --force` the first is the runner's and the second is `deploy`'s.

| Flag |  |
| --- | --- |
| `-c, --concurrency <n>` | How many tasks run at once (1). |
| `-k, --keep-going` | After a failure, go on with the tasks that do not depend on the failed one. |
| `-p, --plan` | Show the plan and run nothing. |
| `-f, --force` | Run everything, whatever the run record says. |
| `-t, --tasks <folders>` | The folders the task files are in, separated by commas. |
| `--root <folder>` | The folder that `inputFiles`, `outputFiles` and the run record's path are relative to (where it runs). |
| `--run-record-path <file>` | Where the run record of passed tasks is kept (`.cache/tasks/record.json` under the root). |
| `--in-process` | Run the tasks in this process, one at a time, for a debugger. |
| `-l, --list` | List the tasks of the folders, with their descriptions. |

These are refused before anything starts, each with the task's name and what to do: a file with no export named as the file, or whose export is not a task; arguments its parser refuses; a dependency that cannot run without arguments and was given none; a destructive task (`isDestructive`) reached as a dependency but not named; two different states of one name; a cycle, shown link by link (every condition, hook and state counts as a link); arguments that are not plain data.

The runner shows the plan, then each task as it starts and ends, then a summary, all on stderr. The exit code is 1 when anything failed, was stopped or was not run.

This is the plan of the command above, run a second time after a change to one test file:

```
plan
  #  task                      action   reason                           in the run
  1  build                     skipped  unchanged, passed 4 min ago      for deploy 1.2 eu us --force, test
  2  migrate 1.2               skipped  unchanged, passed 4 min ago      for deploy 1.2 eu us --force
  3  test                      run      input changed: test/app.test.ts  for deploy 1.2 eu us --force
  4  deploy 1.2 eu us --force  run      dependency changed
```

`build` is skipped because nothing in `src/` changed; `test` runs because a test file changed; `deploy` runs because `test` ran. Each line is one invocation (a task with its arguments) in the order the runner comes to it: its number, the task with its arguments, what will happen (`action`), why (`reason`), and why it is in the run at all (`in the run`), each column lined up. The reason column is as wide as its widest reason of at most 32 characters: a longer one (a long path) overflows on its own line, two spaces before its last column, and the other lines stay narrow. `run`: it runs. `skipped`: it is up to date, so there is nothing to do. `maybe`: it is decided when its turn comes, because a condition (`onlyWhen`) is asked then, because the fingerprint of a state it reads or changes is taken then, or because a task before it may change what it depends on. When a `maybe` runs, the line that says it starts gives the reason found at its turn: `> exportFixtures (state changed: database.local)`. The input hash is explained under "Only what is needed" below.

A reason is short, and the same text is used everywhere a reason is said: in the plan, in the line said when a task starts or is skipped, in the summary, and in a call's outcome from TypeScript (`callOutcomes`). In the plan's data (`Plan.plannedInvocations`, given to `onStart`) each reason is a value with a `kind`, so a repository's runner can ask "was this skipped because nothing changed?" without reading text; `formatReason` and `formatInclusionReasons` (runner.ts) give the short text. The reasons:

| `kind` | Printed | What it means |
| --- | --- | --- |
| `unchanged` | `unchanged, passed 20 s ago` | The input hash is the same as at its last pass, the files it wrote and the states it changed are as it left them, and no task changed a state it reads since. ` (state changes judged irrelevant)` follows when a state it reads was changed since, by changes its `whenChanged` judged not to matter to it. |
| `forced` | `forced` | `--force`: everything runs, whatever the run record says. |
| `neverPassed` | `no pass recorded` | The run record holds no pass of it: it never ran, or its last run failed or was invalidated. |
| `inputFileChanged` | `input changed: src/a.ts +2` | A file its input hash covers differs from its last pass: the first, and how many more. ` by sneakyCount` follows when an invocation of the run wrote it after this one had passed, which then runs again (invalidated). |
| `stateChanged` | `state changed: database.seed by seedDatabase` | A state it reads changed since its last pass: its fingerprint differs, or a task changed it (that task named after `by`). Also a state with a fingerprint that it changed and that no longer has the fingerprint it left. |
| `stateChangedMoreThanRecorded` | `state changed: database.seed (more changes than recorded)` | A state it reads that only tasks change was changed more often since its last pass than the run record keeps, so it runs to be safe. |
| `repositoryChanged` | `repository changed` | It reads the whole repository, and the repository's fingerprint differs: a commit, or a file that git sees. |
| `dependencyChanged` | `dependency changed` | Nothing of its own changed, but the input hash of a task it depends on did. |
| `outputFileChanged` | `output changed: dist/a.js` | A file it wrote at its last pass is gone or changed. |
| `stateCannotBeChecked` | `cannot check state: site.production` | It reads or changes a state that cannot be checked, so it always runs. |
| `repositoryCannotBeChecked` | `cannot check repository: <why>` | It reads the whole repository, and git cannot give its fingerprint (no git checkout, or git cannot be started), so it always runs. |
| `notChecked` | `not checked` | The runner has no up-to-date check (`createUpToDateCheck`), so everything runs. |
| `conditionSaidNo` | `condition said no (for deploy dry)` | At its turn, the condition (`onlyWhen`) of every dependency that brought it into the run said no, so it is skipped. Said only at its turn. |

What makes a skip a `maybe` follows the reason:

| `kind` | Printed after the reason | What it means |
| --- | --- | --- |
| `earlierInvocationMayRun` | `, unless buildSite runs` | An invocation before it will or may run, and it depends on it, reads a state it changes, or reads a file it writes. |
| `fingerprintsTakenAtTurn` | `, unless database.schema changed` | It reads or changes a state with a fingerprint, whose fingerprint is taken only when its turn comes. |

Why it is in the run (the last column), the reasons of one kind grouped, and more than three names cut to the first three and how many more (`for A, B, C +2`):

| `kind` | Printed | What it means |
| --- | --- | --- |
| `dependencyOf` | `for deploy 1.2` | A task of the run depends on it. `for deploy 1.2 (conditional)`: only while its condition (`onlyWhen`) says yes, asked at its turn. |
| `runsBefore` | `before deploy` | Its task names that task in `runsBefore`. |
| `runsAfter` | `after deploy` | Its task names that task in `runsAfter`: it runs once that one has passed. |
| `runsAfterEvenOnFailure` | `after deploy ends` | Its task names that task in `runsAfterEvenOnFailure`: it runs once that one ends, however it ends. |
| `readsStateChangedBy` | `after seedDatabase (database.seed)` | It reads a state that that invocation changes. |
| `readsFileWrittenBy` | `after build (dist/**)` | It reads a file that that invocation writes; `(the whole repository)` when it reads all of it. |
| `namedByHook` | `named by a hook` | A hook of another task names its task, which was not in the run, so the run added it with no arguments. |

Which task declared a hook is not printed in the plan; it is on the edge (`Plan.edges`), and a cycle's message names it.

## Order, failure and stopping

From the tasks named, the runner follows `dependsOn` and the hooks, and adds every invocation it finds, each once (the same task with other arguments is another invocation). A hook applies to every invocation of its target in the run, and adds one with no arguments when there is none. A state adds no invocation: it orders those of the run that change it before those that read it. The order is made once and never changes while the run goes: a condition (`onlyWhen`, asked at its turn) changes whether an invocation runs, not the order.

After a failure nothing new starts, what runs is stopped as its two stop facts allow (the table under "What a task says of itself"), the `runsAfterEvenOnFailure` hooks run, and the rest is not run. Ctrl+C does the same; a second Ctrl+C ends everything at once. With `--in-process` nothing can be ended by force: a task that is safe to kill is waited for, and one that does not end is reported as "does not stop".

A worker is ended once its task has returned and its output has reached the runner, so whatever the task left running (a timer, a promise not awaited) ends with it.

A worker starts with only those Node flags of the runner's process that load modules (`--import`, `--require`, `--loader`, `--conditions`, `--enable-source-maps`, `--experimental-transform-types` and the other switches listed in `moduleLoadingFlags`, workers.ts). So `node --import tsx` reaches it, and a flag that Node refuses in a worker (`--max-old-space-size`, `--title`) does not break it.

What cannot be put right ends the run with exit code 1 and says why: a report of a change of a state the task does not declare in `changesState`, a task invalidated a second time in one run (below), a task that does not stop.

## Only what is needed

Each invocation has an input hash: a hash over its task and arguments, every file its task's file imports (directly or through other files), every file its `inputFiles` names, the fingerprint of every state with a fingerprint that it reads, the fingerprint of the whole repository when it reads that, and the input hashes of the tasks it depends on. Of the files its task's file imports, those it reaches only through the task file of a task it depends on are left out: a group's task file imports its members' task files only to name them, and each member's input hash, which is in the group's, covers them already.

After it passes, the input hash, the hashes of the files it wrote and the fingerprints of the states it changed go into the run record, which is written whole at once. The invocation is skipped when the input hash is the same, the files it wrote are unchanged, the states with a fingerprint that it changed still have the fingerprint it left, and no task has changed a state it reads that only tasks change since its last pass. It is never skipped when it reads or changes a state that cannot be checked, or reads the whole repository where git cannot give its fingerprint. A failed or invalidated invocation is dropped from the run record.

When one invocation writes a file that another reads and nothing they declare orders them, directly or through other invocations, the plan adds that order and says so in a note. When this is found only while running, the reader is invalidated and run again once, and the runner says what to declare.

The run record is a JSON file, by default `.cache/tasks/record.json` under the root (the folder given with `--root`, by default where the command runs). After `build` above passed, it holds (hashes shortened):

```json
{
  "version": 3,
  "passedInvocations": {
    "/home/me/app/tasks/build.ts#build []": {
      "inputHash": "2e75e630f90c9b7e...",
      "passedAtMs": 1795788495979,
      "inputFileHashes": {
        "tasks/build.ts": "45e95f51534eef5f...",
        "lib/build.ts": "deb3bbb712617b8c...",
        "src/app.ts": "a3b135bcfeaabda5..."
      },
      "outputFileHashes": { "dist/app.js": "7c1d0e4a9b2f3c88..." },
      "readStateFingerprints": {},
      "changedStateFingerprints": {}
    }
  },
  "stateChangeLogs": {}
}
```

- `version`: the file's format. A file of another version, one that cannot be read, or one that is not JSON counts as empty, and everything runs again.
- `passedInvocations`: one entry per invocation that passed, by its id: the task file's path in one form (on Windows in lower case with forward slashes, so that `C:` and `c:` from two shells are one task), `#` and the task's name, a space, and its arguments as JSON.
- `inputHash`: the SHA-256 hash of everything the result depends on. An entry whose fields do not fit is dropped, so that invocation runs again.
- `passedAtMs`: when it passed, in milliseconds since 1970 (`Date.now()`), shown in the plan as `passed 4 min ago`.
- `inputFileHashes`: the files its input hash covered (its task file, what that imports, what its `inputFiles` names), each with its hash; relative to the root, or absolute when outside it.
- `outputFileHashes`: the files its `outputFiles` names as they were after it passed, each with its hash: when one has changed or is gone, it runs again.
- `readStateFingerprints`, `changedStateFingerprints`: the fingerprints of the states with a fingerprint that it read at its turn and that it left after its pass, by the state's name.
- `stateChangeLogs`: for each state that only tasks change, the runs of the tasks that changed it (when, which invocation, and what it reported), the newest 50: a pass, or the start of a run that has not passed (it failed, was stopped, or its process was ended), which counts as a change with nothing reported. A reader runs when one of them is newer than its own last pass and matters to it; one whose last pass is older than all of them runs too.

To find the files a task's file imports, the tool's own function (`followRelativeImports`, filesImportedBy.ts) follows relative imports written as strings. It does not see a package's code, a tsconfig path alias, an import whose path is computed, or `require`. A repository that needs those hands in its own function (below).

## A repository's own runner

`cli.ts` is the runner with every default. A repository makes its own with `createRunner`, to name its task folders and add what it needs around each task.

Its `wrapper` is a function the runner calls around every task's run. It is given the invocation and `next`, a function that runs the task; whatever it does before `await next()` happens before the task, and whatever it does after happens after it (a timer, loading settings, starting a service the task needs). It returns what `next()` returned.

```ts
// scripts/runner.ts: this repository's own runner
import {
  call,
  createRunner,
  type Plan,
  type RunnerInvocation,
  type RunReport,
  type TaskResult,
} from '../tools/tasks/runner'
import { ensureDatabaseIsRunning } from './lib/database'
import { deploy } from './tasks/deploy'

/** What a task of this repository may say of itself in its `metadata` field. */
interface OurMetadata {
  /** The task talks to the local database, so the wrapper makes sure the database is running first. */
  readonly needsDatabase: boolean
}

/** Reads a task's `metadata` as `OurMetadata`, or throws: the run is then refused before any task starts. */
function readOurMetadata(metadata: unknown, taskName: string): OurMetadata {
  if (metadata === undefined) return { needsDatabase: false }
  const needsDatabase: unknown =
    typeof metadata === 'object' && metadata !== null ? Reflect.get(metadata, 'needsDatabase') : undefined
  if (typeof needsDatabase !== 'boolean')
    throw new Error(`${taskName}: metadata must be { needsDatabase: boolean }`)
  return { needsDatabase }
}

export const runner = createRunner({
  runnerName: 'scripts', // the name its help shows
  taskFolders: ['scripts/tasks'], // where its task files are
  runRecordPath: '.cache/tasks/record.json', // the run record: what passed, so that it is skipped next time
  readMetadata: readOurMetadata,
  // A wrapper around every task's run: what it does before and after `await next()` happens before and after the task
  wrapper: async (
    invocation: RunnerInvocation<OurMetadata>,
    next: () => Promise<TaskResult>
  ): Promise<TaskResult> => {
    if (invocation.metadata.needsDatabase) await ensureDatabaseIsRunning()
    const startedAtMs = Date.now()
    try {
      return await next()
    } finally {
      console.error(`${invocation.displayName} took ${Date.now() - startedAtMs} ms`)
    }
  },
  // Called once the plan is made, before any task starts
  onStart: (plan: Plan) => console.error(`${plan.plannedInvocations.length} tasks in the plan`),
  // Called when the run has ended, with what became of every task
  onEnd: (report: RunReport) => console.error(report.allPassed ? 'all done' : 'something failed or was stopped'),
  // Called as soon as a task fails, with what it threw
  onFailure: (invocation: RunnerInvocation<OurMetadata>, thrown: unknown) =>
    console.error(`${invocation.displayName} failed:`, thrown),
})

// Its command line: node --import tsx scripts/runner.ts deploy.ts 1.2 eu us
process.exitCode = await runner.main(process.argv.slice(2), { stdout: console.log, stderr: console.error })

// Or from TypeScript, each result typed as its task's
const report = await runner.run([call(deploy, '1.2', ['eu', 'us'], { force: false })])
const outcome = report.callOutcomes[0] // CallOutcome<string>: deploy's function returns a string
if (outcome.state === 'passed') console.log(outcome.result) // a string
```

A task says what the wrapper should know of it in `metadata`, which `readMetadata` reads:

```ts
// tasks/migrate.ts
import { defineTask, plainParser } from '../tools/tasks'

export const migrate = defineTask(import.meta.url, {
  description: 'Migrate the database to the schema of a version',
  parser: plainParser({ positionals: [{ name: 'target', description: 'A version, or latest' }] }),
  run: async (target: string) => (await import('../lib/migrate')).migrate(target),
  metadata: { needsDatabase: true }, // read by the runner's readMetadata: the wrapper starts the database first
})
```

What the functions are given (all types from `tools/tasks/runner.ts`):

- `RunnerInvocation<OurMetadata>`, an invocation: one task with its arguments. `displayName` is how the plan shows it (`deploy 1.2 eu us --force`), `task` is the task (`task.name`, `task.fileUrl`), `taskArguments` its parsed arguments, `metadata` its `metadata` as read by `readMetadata`, `isNamedOnCommandLine` whether it was named on the command line (not reached as a dependency), `invocationId` what tells two invocations apart.
- `Plan`: `plannedInvocations`, each invocation in the order it will run, with `action` (`run`, `skipped`, `maybe`) and `reason`; `edges`, what waits for what; `runnerNotes`, what the runner added of its own.
- `RunReport`: `outcomes`, what became of each invocation (`state`: `passed`, `failed`, `skipped`, `not run`, `stopped`; `result`, `thrownError`, `durationMs`); `allPassed`, whether everything passed or was skipped; `fatalReason`, why the run was ended when something could not be put right.
- `report.callOutcomes` of `runner.run`: one `CallOutcome` per call, its `result` typed as that task's.

`tests/unit/tools/tasks/fixtures/exampleRunner.ts` is a working runner of the same kind, which the tests run.

A repository whose imports the tool's own function cannot follow (tsconfig path aliases, packages of its own workspace, computed import paths) hands in its own:

```ts
import { createRunner, type FilesImportedBy } from '../tools/tasks/runner'
import { filesImportedBy } from './lib/filesImportedBy'

// FilesImportedBy is (file: string) => readonly string[]: given one file (an absolute path), it returns every file
// that file imports, directly or through other files, the file itself first, as absolute paths. The runner hashes
// them all into a task's input hash, so that a change to any of them runs the task again.
const ourFilesImportedBy: FilesImportedBy = filesImportedBy

export const runner = createRunner({ filesImportedBy: ourFilesImportedBy })
```

## The queue alone

`queue/` stands alone: it imports nothing outside its folder (dependency-cruiser's rule `tasks-queue-alone` keeps it so), and the rest of the tool imports it only through `queue/index.ts`. Copy the folder, or import it, to order and run any async work. For example, end-to-end tests against a server that must be stopped however the tests end:

```ts
import {
  AsyncDependencyQueue,
  type QueueReport,
  type RunControl,
  type TaskDefinitions,
} from '../tools/tasks/queue'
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

Both outcomes are tested in `tests/unit/tools/tasks/AsyncDependencyQueue.test.ts`, under "a server for end-to-end tests".

- `dependencies` must have passed first; when one fails, the steps that need it are `not run`. `runsAfterEndOf` only waits for the other step to end, however it ended. A name that is no step is refused when the queue is made; a cycle is refused, with its links, when it runs.
- Of the steps free to start, the one with the higher `priority` starts first, then the one that became free first. At most `concurrency` run at once.
- A failure is a result, never a rejection: nothing new starts but `runsEvenAfterFailure` steps, what runs is stopped as its `stopMode` allows (`'wait'`: awaited; `'signal'`: `control.stopSignal` is aborted, then after `stopGracePeriodMs` it is ended as `'kill'`; `'signalAndWait'`: `control.stopSignal` is aborted, and it is awaited however long it takes; `'kill'`: `control.killSignal` is aborted), and the rest is `not run`. With `keepGoing: true` it goes on with the steps that do not need the failed one.
- `queue.stop(reason)` does the same from outside (for Ctrl+C). `queue.end(reason)` too, and the report's `fatalReason` then says why.
- `queue.invalidate(name, reason)` invalidates a step and every step that waits on it, so that they run again (a running one after it has stopped as its `stopMode` allows); invalidating the same step a second time ends the run.
- `decideAtTurn`, asked when a step's turn comes, may skip it, or say why it runs (`runReason`, the running step's `reason`); `onStateChange` is told every change of a step's state.

## What imports what

Each file imports only from the lines above its own, so a lower part works without the higher ones:

1. `queue/`: nothing outside its folder.
2. `plainData.ts`, `filesImportedBy.ts`, `takeWholeRepositoryFingerprint.ts`, `duration.ts`: Node only.
3. `parser.ts`, `commandParser.ts`, `runRecord.ts`, `defineState.ts`.
4. `task.ts`, then `runningTask.ts`, `discover.ts`.
5. `plan.ts`.
6. `execute.ts`, `summary.ts`, `worker.ts`, `workers.ts`.
7. `upToDate.ts`.
8. `commandLine.ts`.
9. `runner.ts`, `index.ts` (what a task file imports), `cli.ts`.

## The files

| File |  |
| --- | --- |
| `index.ts` | What a task file, a state's file and a function import: `defineTask`, `defineState`, `whenChanged`, the parsers, `taskStopSignal`, `reportStateChange`. |
| `runner.ts` | `createRunner` and `call`: a repository's own runner and the run from TypeScript, and the types they are written with. |
| `cli.ts` | The runner with its defaults, from a shell; the only file that reads the process's arguments. |
| `task.ts` | A task's declaration and its types. |
| `parser.ts` | The parser interface, the plain parser, and the parser of a task with no arguments. |
| `commandParser.ts` | The adapter for a `@bemoje/cli` `Command`, typed by its shape (it does not import the package). |
| `plainData.ts` | Plain data: what may be copied to and from a worker. |
| `plan.ts` | Finding every invocation, the dependencies between them, the refusals, the order, the plan. |
| `queue/` | The owner's `AsyncDependencyQueue` (from `@bemoje/queue`), grown with states, its own limit, stopping and `invalidate()`; the cycle check and the order. It stands alone. |
| `execute.ts` | Running a plan through the queue, each task inside the repository's wrapper; the executor that runs tasks in this process. |
| `workers.ts`, `worker.ts` | The executor that runs each task in a worker thread, and a worker's entry file. |
| `defineState.ts` | A state: its three kinds, `whenChanged`, and its types. |
| `runningTask.ts` | What a running task may ask of the run or tell it: its stop signal, and a report of a change of a state. |
| `upToDate.ts`, `runRecord.ts`, `filesImportedBy.ts`, `takeWholeRepositoryFingerprint.ts` | The input hash, the run record, the files a task's file imports, and the fingerprint of the whole repository from git. |
| `commandLine.ts`, `discover.ts`, `summary.ts`, `duration.ts` | The command line, finding and loading task files, and what a run shows. |

Its tests are in `tests/unit/tools/tasks/`, with real task files in `fixtures/` (a function file and a task file each).
