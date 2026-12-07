# <!-- REPO_NAME -->

<!-- REPO_DESCRIPTION -->

This mono-repo also uses various custom repo management CLI tools, scripts and automated tasks.

### Status

**Libs Test Coverage**

<!-- LIBS_COVERAGE_SUMMARY_TABLE -->

## Table of Contents

<!-- TOC_TABLE -->

## Apps

<!-- APPS_LIST -->

## Scripts

### `devkit` CLI

The [devkit](/apps/devkit) CLI provides development utilities for the monorepo. It is the single consolidated tool for all repo management tasks including builds, code cleanup, insight/analysis, documentation generation, and more.

Run with `yarn dk`, from anywhere in the repo: it works from the repo root, and `yarn dk --help` lists its commands. No workspace has scripts of its own. The root package.json has a script of the same name for most devkit commands (`yarn build-lib` is `yarn dk build-lib`), and scripts that run the tools:

- `yarn build-lib 'libs/*'` and `yarn build-app 'apps/*'` build the workspaces in one process, up to 10 at a time, and end with a summary of what was built, skipped and why, and failed. The commands take one or more workspaces, each a directory name, a path, a package name or a glob, also comma-separated: `yarn build-lib 'string,array' --force` (in quotes: PowerShell takes a comma for a list). A lib is built as ESM only, into one file with its declaration file and source map, and the build checks that it loads by `import` and by `require()` (which loads an ES module on node 22.12 and later). Its published package.json exports the lib itself and the subpaths that the `exports` of the lib's own package.json name (`@bemoje/string/strRepeat`, one for each file directly in `src/` and `src/types/`, which `yarn dk tasks index-ts --fix` writes), and no other. Each subpath is the whole lib, so a subpath is a name and not a smaller load: what makes a program small is its bundler, which leaves out what the program does not use. The build fails when the built file holds what would stop that. How an app is built is in the `"devkit": { "build": { ... } }` field of its package.json. A build is made and checked in the workspace's `dist` folder, and one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root. A build that failed stays in the workspace's `dist` folder, to be looked at.
- `yarn publish 'libs/*'` and `yarn publish 'apps/*'` publish the builds in `.dist` to npm, each after the workspaces it depends on.
- `yarn typecheck`, `yarn knip-check`, `yarn prettier-check`, `yarn prettier-fix`, `yarn eslint-check`, `yarn eslint-fix`, `yarn test` and `yarn test-coverage` run the task of that tool (`yarn dk tasks <task>`, the `-fix` ones with `--fix`), which starts tsc, knip, prettier, eslint or vitest with the settings of this repo (`apps/devkit/src/tasks`). A task is skipped when nothing it reads changed since it last passed; `--force` runs it in full. The words after the script name are globs that narrow the run to their files, a folder too: `yarn test libs/array`, `yarn eslint-check libs/array/src/arrSwap.ts`. The first option that is not one of the task's command, and every word after it, go to the tool: `yarn test libs/array -t 'a name'`, `yarn eslint-check --max-warnings 0`. Such a run always runs, and leaves the record of what passed as it was. `yarn test-watch` starts vitest in watch mode, and `yarn ts <file>` runs a TypeScript file.
- Two gates, each for its moment, none run by a git hook. Each is a list of tasks, run by `yarn dk tasks <gate>`. A task that writes files git holds checks, and writes them only with `--fix`: the fixers `empty-files`, `dash-chars`, `index-ts`, `workspace-imports`, `missing-dependencies`, `eslint` and `prettier`, `readme`, and `install`, which without it installs from the lockfile as it is.
  - `yarn precommit`, before each commit, with `--fix`: the install, the fixers, each after the one before (they rewrite files), the typecheck and the tests.
  - `yarn prepush`, before each push, with `--fix`: the install, the fixers, the checks (TSDoc, typecheck, knip, the platform check), all the tests with coverage, the READMEs, and the check that every file is covered in full. It rewrites files, so commit after it. Before a release, `yarn prepublish` runs it with every task in full and without `--fix` (`yarn dk tasks prepush --force`), so it writes nothing: a file it would fix, or a README that is not as it is written, fails it. Then run `yarn prepush`, commit what it wrote, and run `yarn prepublish` again.
- How a gate runs: each task says which files it reads and writes. A task is skipped when nothing it reads changed since it last passed, by a record of the hashes of those files (`.cache/tasks/record.json`), and works on the changed files where its tool can: Prettier and the two fixers of single files on the changed files, ESLint and the tests on the changed files and every file that imports one, the others on the whole repo. The tasks with no order between them run at the same time; a task that fails stops the run, and the summary names what passed, was skipped, failed, was stopped and was not run. The next run does what failed or was stopped, and what changed since. Each task is a command of `tasks` (`yarn dk tasks typecheck`), and `yarn dk run` runs several at once (`--list` lists them). `--plan` prints what would run and why, and runs nothing; `--force` runs every task in full; `--fix` lets the fixers repair, and without it they run at the same time, as checks. Globs after the names narrow the run to those files: `yarn dk tasks prepush 'libs/string/**'` (a task that works on the whole repo says so in the plan).
- What the gates and the configs of the tools need to know of the repo is in [`repo.config.ts`](/repo.config.ts), typed by `defineRepoConfig` of `@bemoje/monorepo`: what each file is, by tags (see [Tags](#tags)); for each tool a query of the tags of the files it works on (`['code', '!ignored']`) and the tags of the config files that decide its result; which files are tests and what the coverage counts. What a config file that is code imports decides the result too, and is not named: it is read from the imports, as those of a test are. What a tool's own file already says stays there: what git, Prettier and ESLint leave out (`.gitignore`, the one ignore file of the repo, which is the tag `ignored`), where the workspaces are (`workspaces` of `package.json`), what tsc takes in (the tsconfig files). A test that reads files of the repo without importing them says which at its top, `// @reads <glob> ...` followed by a blank line, so that a change in one of them runs that test again. Its `programs` part says how each program that devkit starts is started, where it differs from the built-in way: a program on the PATH, the bin of an installed package, a package fetched for the run, or a TypeScript file, each with arguments of its own (the editor that `dk config` opens is one). Its `devkit` part holds devkit's own settings, where they differ from its built-in ones: the templates of the files of a new lib.
- `yarn dk reports repo` prints what `repo.config.ts` declares and what follows from it, as the gates have it: every tag with what it means, its definition and how many files have it, the tags devkit provides, the files that git holds and no tag takes, the query and the config of each tool, the workspaces with their kind, and how many files each tool works on and how many decide its result. `--files` lists the files, `--json` prints it all as JSON. `yarn dk reports repo tags <file...>` prints the tags of files, and `yarn dk reports repo files <query...>` the files of a query (see [Asking the tags](#asking-the-tags)).
- `yarn platform-check` checks the platform of the libs, see [Platform](#platform), that devkit can read all of the config it reads, and the files of the repo by their tags: a file that git holds and that is tagged `temp`, a file that git holds and that no tag of `repo.config.ts` takes, and a file that a tag names by its path and that is not there (unless `.gitignore` leaves it out, as the file of one machine) each fail it. It is part of `yarn prepush`.
- `yarn DK` runs the published `@bemoje/devkit` of an older version, kept as a backup for when the repo's own devkit is broken. So that it can serve, devkit never fails on config it does not understand: a key it does not know, or a value of the wrong form, is left out with a warning, and the command goes on. Being strict is the job of `yarn platform-check`, which fails on every such problem in the repo.

## Tags

A file is rarely one thing: `libs/cli/src/lib/Command.example.test.ts` is an example and a test, and `libs/array/tsconfig.json` is a config file, TypeScript's, in a workspace that is a lib. [`repo.config.ts`](/repo.config.ts) says what each file is by tags, and a file has every tag that takes it, so a question is a combination of them: `ts !test lib`.

A tag is a glob, a list of globs, or an object of `files` (a glob or a list of them), `any`, `all` and `not` (other tags) and `what` (what it means). A list of globs is read in order, as `.gitignore` is: each glob that matches decides, a later one over an earlier one, and a glob with `!` in front takes the file out again (`['.changeset/*.md', '!.changeset/README.md']`). A tag has the files of its globs and of the tags of its `any` (every file, when it has neither), of those only the ones that every tag of its `all` has, and none that a tag of its `not` has. In a glob, `<workspace>` stands for the folders of the workspaces, and `<lib>` and `<app>` for those of a lib and of an app. The tags marked (devkit) below are made by devkit from the files they name, and every file that git holds is to have a tag of `repo.config.ts`.

- An example file is `*.example.*`, anywhere; the folder of examples is `examples/`, directly in a workspace's folder, beside `src/`. Both are the tag `example`.
- A test is `*.test.ts` or `*.spec.ts`: the tag `test`.
- A temp file is `*.temp.*`: it can be deleted at any time with no harm, and is never in git.

The tags, with the number of files of the repo that have each, as the task `readme` found them. Those marked (devkit) are not written in `repo.config.ts`: devkit makes their globs from the files named, and they can be named as any other:

<!-- TAGS_TABLE -->

### Asking the tags

- `yarn dk reports repo tags <file...>` prints the tags of each file (a path from the root; it need not be there).
- `yarn dk reports repo files <query...>` prints the files of a query: each word a tag, or `!tag` for the files without it, and tags joined by `+` for the files of any of them: `yarn dk reports repo files ts !test lib`, `yarn dk reports repo files source+config`. No word needs quotes.
- In code, `@bemoje/tags` asks them: `getRepoTags(root, config)` of `@bemoje/monorepo` gives the tags of a repo, `indexTags(tags, files)` tags the files once, and `filesTagged(index, 'ts', '!test', or('source', 'config'))`, `tagsOf(index, file)` and `untaggedFiles(index)` answer from it, and `isTagged(tags, file, 'test')` for any one file. `globsOf(tags, 'code', '!ignored')` gives the globs of a query as the tags write them, for a tool's config that takes globs only; for the files of two tags at once (`all`, `and`) there are none, and a tag that says them with one glob is declared (`libSourceTs`).

## Workspaces

Workspaces are discovered from glob patterns defined in [`package.json`](/package.json):

<!-- WORKSPACES_TABLE -->

### Documentation

#### TSDoc

- **Minimal**: Assume the reader knows node/js/ts fairly well. Avoid unnecessary verbosity. Avoid @param, @returns tags by default unless they describe something that is not obvious.
- **Assume IDE**: Assume that the docs are to be read inside an IDE, so do not describe things that are obviously apparent from the code or that can be inferred from the type system (like params) or more easily seen with common IDE features (like references to other files.).
- **`@examples`**: Assume reader is a skilled programmer. Omit examples if usage is obvious. May be pseudo code. Intended for understanding, eg. a function interface in 1-2 seconds. More elaborate examples are welcome, but should be in the test file, see [Testing Patterns](#testing-patterns).

## External Dependencies

In order to have as few dependencies as possible, this repo attempts to avoid having multiple dependencies that do the same thing.

### Strict Version Sync

All dependencies should use the same version across all workspaces. This is neither checked nor enforced, but will be soon: [issue #29](https://github.com/bemoje/mono/issues/29).

### Introducing New Dependencies

Before introducing a new dependency, check if if one of the library packages already provides the functionality you need.

- **es-toolkit**: <!-- ES_TOOLKIT_INFO -->
- **iter-tools**: <!-- ITER_TOOLS_INFO -->
- **type-fest**: <!-- TYPE_FEST_INFO -->
- **upath**: <!-- UPATH_INFO -->
- **fs-extra**: <!-- FS_EXTRA_INFO -->
- **ansi-colors**: <!-- ANSI_COLORS_INFO -->

### libs

Workspaces in the [`libs/`](/libs/) directory may have additional directories/files but the directories and files shown below are those that are required in every workspace.

#### Directory Structure

```
libs/<package-name>/
├── CHANGELOG.md          # Changelog generated by changesets
├── package.json          # Package metadata, without scripts: devkit builds and publishes it
├── README.md             # Package documentation
├── tsconfig.json         # Extends ../../tsconfig.json
├── tsup.config.mjs       # Spreads ../../tsup.config.base.mjs, and adds only what the lib builds differently
├── examples/             # Optional: files of example usage, run by hand (a single example file anywhere is *.example.*)
└── src/
    ├── index.ts          # Barrel export file (auto-generated)
    ├── *.ts              # The exported values: one export a file, named as the file
    ├── types/*.ts        # The exported types: one export a file, named as the file
    ├── tests/            # The test of the index (auto-generated), index.test.ts
    ├── <folder>/**/*.ts  # Internal to the lib: any other folder of src/ is no export
    └── **/*.test.ts      # Test files (Vitest)
```

#### Platform

A lib declares where it runs in its package.json: `"devkit": { "platform": "node" }` for node only, or `"neutral"` for anywhere, a browser too. The field is not published.

`yarn platform-check` reads from the source what ties each lib to node, and fails when a lib declared `neutral` has such a tie:

- one of its source files imports a node built-in, also as a type,
- it imports a package from which a built-in is reached, as a browser bundler resolves it,
- its source does not typecheck without the types of node (`process`, `Buffer`, `NodeJS.Timeout`),
- it imports from another lib that is tied to node. A published lib is one bundle, so importing one file of it loads all of it.

A lib that declares nothing is not there yet: it counts as node, and the check warns with what ties it to node, or that it can be declared `neutral`. It never fails the check.

## Tests

The 'vitest' test framework is used for unit tests. To run specific test(s), use `yarn test <GLOB_PATTERN>` (add `--force` to run tests that passed and that no change affects)

### Test Coverage

For full coverage reports, use `yarn test-coverage` which will run tests in all workspaces and generate a coverage report for all workspaces.

The coverage report is written to `.dist/coverage/`, next to the builds; `yarn test-coverage:open` opens it.

## Style Guide

### Type Definitions

- **types**: Use `type` for simple type definitions and structs that describe the shape/structure of data.
- **interfaces**: Use `interface` for actual interfaces that are implemented by classes or similar and are important programmer instructions/contracts, usually to enforce a design pattern.
  - These must be public facing named exports and each should have their own file.
  - These should have good TSDOC documentation, eg. its purpose, what problem it solves, what it enforces, how to use it.
  - Mention any used design patterns by NAME, eg. "This interface is used to enforce the Factory design pattern".

#### Import/Export Patterns

- **`src/`**: All source code files should be placed in the workspace's `src/` directory.
- **`src/index.ts`**: The `src/index.ts` of a lib is an auto-generated barrel file (`yarn fix-index-ts`): it re-exports every file directly in `src/` and in `src/types/` by the name of the file and nothing else of it (`export { foo } from './foo'`, `export type { Foo } from './types/Foo'`), and nothing of any other folder of `src/`, which is internal to the lib. `yarn fix-index-ts` also writes the `exports` of the lib's package.json, one entry for each of those files, and the test of the index, `src/tests/index.test.ts`.
- **public API exports**: Use named export for anything public facing. No default exports.
- **public API files**: A file directly in `src/` or `src/types/` is public facing, and exports one name, the name of the file: a value (function, class, const, enum) in `src/`, a type (interface, type alias) in `src/types/`. It may also be the default export of the file. `yarn dk tasks index-ts` fails on a file that breaks this.
- **PascalCase naming exception**: Functions that are constructor-like (return other functions, often validators) should use PascalCase naming to indicate their constructor semantics, e.g., `IsLength()`, `IsFileExt()`.
- **internal files**: Helpers, utils and other internal objects should stay in the file they are used in and are not exported, unless:
  - If used in multiple files, move it to a new file in a folder of `src/` other than `types/` (such as `src/internal/`), and (ONLY!) default export it.
  - If internal helpers need unit testing (should not be be the case as it indicated bad untestable design), either refactor to more testable design or otherwise move it to a new file in such a folder, default export it and create test file matching that filename.

**Example `libs/` directory refactoring**

```typescript
// Use named exports for functions to be exported out of the workspace module.
export function one() {
  internalHelperUsedInOnlyOneFile()
  internalHelperUsedInMultipleFiles()
  internalHelperThatNeedsUnitTests()
}

// move to its own file and default export it from there. No named export.
export function two() {
  internalHelperUsedInMultipleFiles()
  internalHelperThatNeedsUnitTests()
}

// stays in this file. no export.
function internalHelperUsedInOnlyOneFile() {}

// move to its own file and default export it from there. No named export.
function internalHelperUsedInMultipleFiles() {}

// move to its own file and default export it from there. No named export.
function internalHelperThatNeedsUnitTests() {}
```

### Test Patterns

```typescript
import { describe, expect, it } from 'vitest'
import { assert } from 'node:assert' // use node-native assert for example code
import { functionToTest } from './functionToTest'

describe(
  // when renaming functions in IDE, this will automatically update to the new name
  functionToTest.name,
  () => {
    // tests are also documentation. Instead of long TSDOC comments with examples. Test suites may have an 'examples' 'it' block with examples. This way examples are sure to be updated when code is changed,
    it('examples', () => {
      // do not use 'expect' inside actual example code. Use node-native 'assert' and just expect the entire example to not throw on assertions.
      expect(() => {
        // example usage
        const one = 1
        // ...

        // simple assertions
        assert.deepStrictEqual(one, 1, 'one' /* short reference, not description */)
        //...
      }).not.toThrow()
    })

    describe('Some meaningful categorization two...', () => {
      it('should ...', () => {})
      it('should ...', () => {})
      it('should handle edge case one', () => {})
      it('should handle edge case two', () => {})
    })

    describe('Some meaningful categorization one...', () => {
      // ...
    })
  }
)
```

Class tests should follow same guides as function tests, and additionally:

```typescript
describe(ClassToTest.name, () => {
  describe('constructor', () => {})

  // Use prototype to get method names dynamically
  describe(ClassToTest.prototype.methodName, () => {})
  describe(ClassToTest.prototype.methodTwo, () => {})
})
```

## Libraries

<!-- LIBRARY_EXPORTED_MODULES -->
