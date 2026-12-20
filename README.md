# <!-- REPO_NAME_START generated, overwritten -->mono<!-- REPO_NAME_END -->

<!-- REPO_DESCRIPTION_START generated, overwritten -->

TypeScript utility libraries monorepo. Libraries are published to npm under the @bemoje scope.

<!-- REPO_DESCRIPTION_END -->

## Table of Contents

<!-- TOC_START generated, overwritten -->

- [mono](#mono)
  - [Table of Contents](#table-of-contents)
  - [Apps](#apps)
  - [Scripts](#scripts)
    - [Devkit commands](#devkit-commands)
  - [Config](#config)
    - [Tags](#tags)
      - [Asking the tags](#asking-the-tags)
  - [Workspaces](#workspaces)
    - [Documentation](#documentation)
      - [README files](#readme-files)
      - [TSDoc](#tsdoc)
    - [libs](#libs)
      - [Directory Structure](#directory-structure)
      - [Platform](#platform)
  - [External Dependencies](#external-dependencies)
    - [Strict Version Sync](#strict-version-sync)
    - [Holds](#holds)
    - [Introducing New Dependencies](#introducing-new-dependencies)
  - [Tests](#tests)
    - [Test Coverage](#test-coverage)
  - [Style Guide](#style-guide)
    - [Type Definitions](#type-definitions)
      - [Import/Export Patterns](#importexport-patterns)
    - [Test Patterns](#test-patterns)
  - [Libraries](#libraries)

<!-- TOC_END -->

## Apps

<!-- APPS_START generated, overwritten -->

- [bfind](/apps/bfind/README.md) - Fast file path and content search in interactive prompt.
- [devkit](/apps/devkit/README.md) - Development utilities for the monorepo.
- [linkedin-resume](/apps/linkedin-resume/README.md) - A CLI tool to generate a LinkedIn resume in PDF, HTML, and Markdown formats.
- [pkg-runner](/apps/pkg-runner/README.md) - A CLI tool to run npm/yarn scripts with an interactive prompt to select which script(s) to run.
- [playground](/apps/playground/README.md) - Scratch/dev workspace for experimentation.
- [work](/apps/work/README.md) - How work is done in this repo with Claude Code: laws, works, tasks, typed events, and their status as a text and as a page.

<!-- APPS_END -->

## Scripts

The scripts of the root `package.json`:

- `yarn ts <file>`: run a TypeScript file.
- `yarn dk`: [devkit](/apps/devkit), the one tool for repo management: builds, publishing, checks and fixes, reports and the READMEs.
- `yarn work`: works and tasks with Claude Code ([work](/apps/work)).
- `yarn bfind`: fast file path and content search ([bfind](/apps/bfind)).
- `yarn precommit`, before a commit: the cleanup, missing dependencies, constraints, ESLint, Prettier, the typecheck, and the tests that the changes since the last commit affect. It rewrites files, so commit after it.
- `yarn prepush`, before a push: `precommit` with the install, the READMEs, knip, the platform check and the search for tests that are not written yet (`it.todo`), and the tests that the changes since the last push affect (all of them with no upstream).
- `yarn prepublish`, before a release, once `prepush` passes: `prepush` with the caches cleared and all the tests, with coverage.
- `yarn gateLog`: follow the newest gate log live.
- `yarn startWorkApp`: start the site of the work app, and open it in the browser.

The gates are the bash scripts of `scripts/` (`precommit.sh`, `prepush.sh`, `prepublish.sh`), one step a line: they need bash, which Git for Windows gives. `yarn precommit` is `yarn work gate precommit`, and so for the others: it runs the script with the same flags, output and exit code, and records that the gate runs, so the site shows it ([work](/apps/work#commands)). They run their checks with `yarn dk run`: in one process, in order, stopping at the first that fails. The commands fix what they can: there is no `--fix`. The scripts have the exact lists. With `-q` after the gate's name (`yarn precommit -q`) a gate holds the stdout of its steps and prints it only when the gate fails, and exits with the code of the failing step: a passing gate prints just `gate passed: ...`. Without it everything is shown as it happens. With `--no-color` they print no color, on a terminal too. With `--debug` every step prints in full what it holds back (the eslint summary, vitest's report). `scripts/flags.sh` is what the three share.

`eslint` lints a file again when anything that can alter its result changed since it last came out with no message: its content, a file it imports however deep (imports of types too) or the package.json of their workspace, a file of the same name, or a global input (the lint config and what it imports, a tsconfig, the lockfile, a global declaration), which lints every file. A file with a message is linted every run. The stamps are in `.cache/eslint/`.

### Devkit commands

`yarn dk <command> --help` says the rest.

<!-- DEVKIT_COMMANDS_START generated, overwritten -->

- `config` - Open repo.config.ts in the editor.
- `run` - Run several commands in one process, in order, and stop at the first that fails.
- `create-libs-workspace` - Create a new library in the libs folder.
- `clear-node-modules` - Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.
- `cleanup` - Run repo quick cleanup jobs
- `missing-dependencies` - Add each imported package that package.json does not list (yarn add).
- `constraints` - Bring every workspace to the highest range of a package that any workspace declares (yarn constraints --fix).
- `readme` - Write each part of a README that is out of date.
- `clear-caches` - Delete the cache folder of the repo.
- `eslint` - Lint the repo with eslint, fixing what it can.
- `prettier` - Format the repo with prettier, and list the files it changed.
- `typecheck` - Typecheck the repo, .vue files included.
- `knip` - Find unused files, exports and dependencies with knip.
- `platform-check` - Check that the platform-neutral libs reach nothing of node, and that the files that cannot import repo.config.ts agree with it.
- `todo-tests` - Fail while a test is it.todo.
- `vitest` - Run the tests: those a change affects, all of them with coverage, or selected files.
  - `run` - Run selected test files
  - `precommit` - Run the tests that the changes since the last commit affect.
  - `prepush` - Run the tests that the changes since the last push affect.
  - `prepublish` - Run all the tests with coverage, and check that every file is covered in full.
  - `open-coverage` - Open the coverage report of the last run with coverage.
- `outdated` - List the dependencies of every workspace that have a newer version, by npm outdated.
- `start-work-app` - Start the site of the work app, and open it in the browser.
- `report` - Print a report on the repo: its config, files, imports, exports or lines of code.
  - `details` - Print what repo.config.ts declares and what follows from it.
  - `tags` - Print the tags of each file, a path from the repo root.
  - `files` - Print the files of the repo that a query of tags selects.
  - `import-statements` - Print an import statement for each value export of every lib, by its package name.
  - `imported-files` - List the most imported files across the repo.
  - `deps-for` - List imports recursively for specified entry points.
  - `deps` - List all imported internal and external dependencies for each workspace.
  - `node-deps` - List all imported built-in node dependencies for each workspace.
  - `count-lines` - Count lines of code in the repo.
  - `unused-exports` - List the exports of libs that no file imports, and the files of libs and apps that only their own tests use.
  - `lib-exports` - List all available modules and their exports from the libs directory.
- `build` - Build each selected lib and app in its dist folder.
- `publish` - Publish each selected workspace to npm, each after those it depends on.
- `for` - Workspace actions
  - `workspace` - Run a command of the package manager in one workspace.
  - `workspaces-parallel` - Run a command of the package manager in the selected workspaces, in parallel.
  - `workspaces-sequential` - Run a command of the package manager in the selected workspaces, one at a time.
- `changeset` - From a change to a new version on npm, one step per command.
  - `status` - 1. What is unreleased, what has a changeset, what would go wrong.
  - `rebundle` - 2. Write the changeset for the apps that only carry a changed lib.
  - `add` - 3. Write a changeset.
  - `seen` - 3. Mark changes that alter nothing that is built or published as seen: no changeset.
  - `plan` - 4. The versions that the changesets add up to.
  - `version` - 5. Apply them: bump versions, write CHANGELOG.md, delete the changesets.

<!-- DEVKIT_COMMANDS_END -->

## Config

[`repo.config.ts`](/repo.config.ts) is the one place of the config of the repo: its layout (folders, files, extnames, the files of a build), the caches, the tags, the files of each tool. It is data that imports nothing at run time, so the code of devkit, `libs/monorepo` and the configs of the root that are TypeScript import it (`import repo from '../../../repo.config.ts'`), and TypeScript checks it: a wrong name is an error, not a warning. No other workspace imports it (ESLint, `mono/repo-config`): where a lib that stands on its own has a default that this repo names too, devkit hands it the name of the config.

These files cannot import `repo.config.ts`, so `yarn dk platform-check` checks them against it and names both on a mismatch:

- `package.json`: `workspaces`, the folders of `kinds`.
- `tsconfig.json`: what it extends, its `tsBuildInfoFile` in the cache, and the builds in `exclude`.
- `tsconfig.paths.json`: the entry file of each lib.
- The `tsconfig.json` of each workspace: it extends that of the root.
- `.gitignore`: the builds, the cache and the installed packages.
- `yarn.config.cjs`: it loads `yarn.config.ts` and nothing else. Yarn reads no TypeScript config, so it is the one config that is not TypeScript; `yarn.config.ts` imports `repo.config.ts` itself, as node loads it plainly.

### Tags

A file is rarely one thing: `Command.example.test.ts` is an example and a test, and the `tsconfig.json` of a lib is a config file, TypeScript's, in a workspace that is a lib. [`repo.config.ts`](/repo.config.ts) says what each file is by tags, and a file has every tag that takes it, so a question is a combination of them: `ts !test lib`.

A tag is a glob, a list of globs, or an object of `files` (a glob or a list of them), `any`, `all` and `not` (other tags) and `what` (what it means). A list of globs is read in order, as `.gitignore` is: each glob that matches decides, a later one over an earlier one, and a glob with `!` in front takes the file out again (`['.changeset/*.md', '!.changeset/README.md']`). A tag has the files of its globs and of the tags of its `any` (every file, when it has neither), of those only the ones that every tag of its `all` has, and none that a tag of its `not` has. In a glob, `<workspace>` stands for the folders of the workspaces, and `<lib>` and `<app>` for those of a lib and of an app. The tags marked (devkit) below are made by devkit from the files they name (their globs are not listed here), and can be named as any other. Every file that git holds is to have a tag of `repo.config.ts`.

The tags:

<!-- TAGS_START generated, overwritten -->

- `ts`
  - `**/*.{ts,tsx,mts,cts}`
- `js`
  - `**/*.{js,mjs,cjs,jsx}`
- `vue`: Vue single-file components
  - `**/*.vue`
- `code`
  - `any: ts js vue`
- `declaration`: declarations
  - `**/*.d.{ts,mts,cts}`
- `test`: vitest test suite (`.test.` or `.spec.`)
  - `**/*.{test,spec}.ts`
- `example`: working, tested example usage: an example file anywhere, and the examples folder of a workspace
  - `**/*.example.*`
  - `<workspace>/examples/**`
- `benchmark`: benchmark files
  - `**/*.benchmark.*`
- `temp`: can be deleted at any time with no harm; never in git
  - `**/*.temp.*`
- `internal`: internal to a lib: in a folder of its src/ other than types/, so no export of it
  - `<lib>/src/*/**`
  - `!<lib>/src/types/*`
- `engine`: the engine that starts child processes: the only code that imports child_process, cross-spawn or execa
  - `libs/run/src/**`
- `devkit`: the tools of this repo: with the configs of the root, the only code that imports repo.config.ts
  - `apps/devkit/**`
  - `libs/monorepo/**`
- `source`
  - `<workspace>/src/**`
- `sourceTs`: the TypeScript of the src folder of a workspace
  - `<workspace>/src/**/*.{ts,tsx,mts,cts}`
- `libSourceTs`: the TypeScript of the src folder of a lib
  - `<lib>/src/**/*.{ts,tsx,mts,cts}`
- `libPackage`
  - `<lib>/package.json`
- `shipped`: what the build of a workspace publishes
  - `all: source`
  - `not: test example benchmark temp config`
- `playground`: tried out by hand
  - `apps/playground/**`
- `formatted`
  - `**/*.{ts,tsx,mts,cts,js,mjs,cjs,jsx,json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql,vue}`
- `docs`: for a reader
  - `**/*.md`
  - `LICENSE`
- `changeset`: a change to release (`yarn dk changeset`)
  - `.changeset/*.md`
  - `!.changeset/README.md`
- `prompt`: the prompt of a slash command of Claude Code
  - `.claude/commands/*.md`
- `schema`: a JSON schema
  - `**/*.schema.json`
- `gate`: a gate: the steps of `yarn precommit`, `prepush` or `prepublish`, one a line; or `flags.sh`, which they source
  - `scripts/*.sh`
- `lockfile`: the versions installed, written by yarn
  - `yarn.lock`
- `patch`: a patch of a dependency that yarn applies at install (`yarn patch`): byte-exact, never formatted
  - `.yarn/patches/*.patch`
- `package`
  - `package.json`
  - `<workspace>/package.json`
- `repo`
  - `repo.config.ts`
- `yarn`
  - `.yarnrc.yml`
  - `yarn.config.cjs`
  - `yarn.config.ts`
  - `.env.yarn`
  - `.yarn/patches/*.patch`
- `git`
  - `.gitattributes`
  - `.gitignore`
- `typescript`
  - `tsconfig.json`
  - `tsconfig.paths.json`
  - `<workspace>/tsconfig.json`
- `eslint`
  - `eslint.config.ts`
- `prettier`
  - `prettier.config.ts`
- `editorconfig`
  - `.editorconfig`
- `vitest`
  - `vitest.config.ts`
- `knip`
  - `knip.config.ts`
- `tsup`
  - `tsup.config.ts`
  - `<workspace>/tsup.config.ts`
- `changesets`
  - `.changeset/config.json`
- `vscode`
  - `.vscode/settings.json`
  - `.vscode/extensions.json`
  - `.vscode/tasks.json`
- `claude`
  - `.claude/settings.json`
  - `.claude/settings.local.json`
- `config`: configuration of a tool or of the repo: each file named as one (`.config.`), and those of each tool
  - `**/*.config.*`
  - `any: package repo yarn git typescript eslint prettier editorconfig vitest knip tsup changesets vscode claude`
- `ignored` (devkit, from `.gitignore`): what the .gitignore of the root leaves out
- `workspace` (devkit, from `package.json`): in a workspace: in a folder that the `workspaces` of the root package.json name
- `root` (devkit, from `package.json`): in no workspace
- `lib` (devkit, from `package.json`): in a lib (`<lib>`)
- `app` (devkit, from `package.json`): in an app (`<app>`)
- `private` (devkit, from `package.json` and the package.json of each workspace): in a workspace whose package.json says `"private": true`, which is not published
- `published` (devkit, from `package.json` and the package.json of each workspace): in a workspace that is published: its package.json does not say `"private": true`

<!-- TAGS_END -->

#### Asking the tags

In a terminal: `yarn dk report tags --help` and `yarn dk report files --help`. In code: [`@bemoje/tags`](/libs/tags/README.md), and `getRepoTags` of [`@bemoje/monorepo`](/libs/monorepo/README.md) for the tags of this repo.

## Workspaces

Workspaces are discovered from glob patterns defined in [`package.json`](/package.json):

<!-- WORKSPACES_START generated, overwritten -->

- lib (`libs/`): array, cli, cli-config, composition, config, crypto, date, decorators, eslint, fn, fs, is, iter, map, monorepo, node, number, object, os, path, profiler, prompt, queue, regex, run, stacktrace, string, table, tags, tasks, template, terminal, tschema, types
- app (`apps/`): bfind, devkit, linkedin-resume, pkg-runner, playground, work

<!-- WORKSPACES_END -->

### Documentation

#### README files

A README holds what a developer needs: the explanation of concepts, lists and other documentation. It leaves out details of the implementation, which go stale and which the code shows. What only an LLM needs is in [`CLAUDE.md`](/CLAUDE.md).

#### TSDoc

- **Minimal**: Assume the reader knows node/js/ts fairly well. Avoid unnecessary verbosity. Avoid @param, @returns tags by default unless they describe something that is not obvious.
- **Assume IDE**: Assume that the docs are to be read inside an IDE, so do not describe things that are obviously apparent from the code or that can be inferred from the type system (like params) or more easily seen with common IDE features (like references to other files.).
- **`@examples`**: Assume reader is a skilled programmer. Omit examples if usage is obvious. May be pseudo code. Intended for understanding, eg. a function interface in 1-2 seconds. More elaborate examples are welcome, but should be in the test file, see [Test Patterns](#test-patterns).

### libs

Workspaces in the [`libs/`](/libs/) directory may have additional directories/files but the directories and files shown below are those that are required in every workspace, but for `CHANGELOG.md`, which a workspace gets at its first release (`libs/tasks` has none yet).

#### Directory Structure

```
libs/<package-name>/
├── CHANGELOG.md          # Changelog generated by changesets
├── package.json          # Package metadata, without scripts: devkit builds and publishes it
├── README.md             # Package documentation
├── tsconfig.json         # Extends ../../tsconfig.json
├── tsup.config.ts        # Spreads ../../tsup.config.ts, and adds only what the lib builds differently
├── examples/             # Optional: files of example usage, run by hand (a single example file anywhere is *.example.*)
└── src/
    ├── index.ts          # Barrel export file (auto-generated)
    ├── *.ts              # The exported values: one export a file, named as the file
    ├── types/*.ts        # The exported types: one export a file, named as the file
    ├── tests/            # The test of the index (auto-generated), index.test.ts
    ├── <folder>/**/*.ts  # Internal to the lib: any other folder of src/ is no export, but a file that sideEffects names
    └── **/*.test.ts      # Test files (Vitest)
```

#### Platform

A lib declares where it runs in its package.json: `"devkit": { "platform": "node" }` for node only, or `"neutral"` for anywhere, a browser too. The field is not published.

`yarn dk platform-check` reads from the source what ties each lib to node, and fails when a lib declared `neutral` has such a tie:

- one of its source files imports a node built-in, also as a type,
- it imports a package from which a built-in is reached, as a browser bundler resolves it,
- its source does not typecheck without the types of node (`process`, `Buffer`, `NodeJS.Timeout`),
- it imports from another lib that is tied to node. A published lib is one bundle, so importing one file of it loads all of it.

A lib that declares nothing is not there yet: it counts as node, and the check warns with what ties it to node, or that it can be declared `neutral`. It never fails the check.

## External Dependencies

In order to have as few dependencies as possible, this repo attempts to avoid having multiple dependencies that do the same thing.

### Strict Version Sync

Every workspace, the root included, declares for a package the highest range that any workspace declares for it. The playground follows and never leads: it is no source, and is set to that range, lowered too. Peer ranges and `workspace:` ranges are left alone.

The rules are in `yarn.config.ts` (`yarn constraints`). The gates run them with `yarn constraints --fix` (`dk constraints`): it writes the ranges, says which, and installs. It fails for what it cannot mend, such as two forms of one version (`^1.2.0`, `~1.2.0`): make them one by hand.

### Holds

A dependency that is not raised past a version is an entry of `holds` in `repo.config.ts`: its name, the bound (`below`) and why. A package that a `patch:` of the root `resolutions` pins is held without an entry. `yarn dk outdated` lists a held package, and one that the peer range of an installed package forbids (read from `yarn.lock`), in its own group, "Held", with why; a newer version below the bound is still offered, and when `latest` is held, the highest version that is allowed is offered beyond the range, as "raise to". `yarn dk constraints` warns, on stderr, for a workspace that declares a held package with a range that starts at or past the bound. It is advice: no gate fails because of a hold.

### Introducing New Dependencies

Before introducing a new dependency, check if one of the library packages already provides the functionality you need.

## Tests

The 'vitest' test framework is used for unit tests. Run one test file with `yarn vitest run <file> --reporter=agent`. The gates run the tests that a change affects, found from the imports of each test (`yarn dk vitest precommit`, `yarn dk vitest prepush`). A gate prints nothing of vitest when the tests pass, and all of it when one fails.

`libs/monorepo`, `apps/devkit` and `apps/work` are dev only: they exist to work on this repo, and are tested to the scope below. Every other workspace is tested in full.

1. A test is written where important logic, if wrong, could cause a bug that is overlooked and then becomes a real problem for the published packages, or a bug that is really hard to find.
2. The code of the gates, of the build and of the release pipeline is tested, so we know it works as expected. So is what says the repo config is correct.
3. Nothing else is: not a trivial helper, not formatting or wording, not the look of a page, not a report, and not a test that only repeats the implementation.
4. A test is a unit test: it gives a function its input and checks what comes back, and starts no process and uses no network. A mock stands at such a boundary. In `libs/monorepo` and `apps/devkit` it makes no file or folder either; in `apps/work` it may make a temp folder, as its events are a file. Reading the repo's own config files (`package.json`, `repo.config.ts`) is allowed.
5. A gate is tested by unit tests of the logic of each of its steps, and by one test that reads `package.json` and checks that each gate names its steps in order and records its own pass. No test runs a whole gate.

### Test Coverage

`yarn dk vitest prepublish` runs every test with coverage. Vitest fails for each file that is not covered in full, and names it. The tag `devkit` (`apps/devkit` and `libs/monorepo`) is left out.

The coverage report is written to `.dist/coverage/`, next to the builds; `yarn dk vitest open-coverage` opens it.

## Style Guide

### Type Definitions

- **types**: Use `type` for simple type definitions and structs that describe the shape/structure of data.
- **interfaces**: Use `interface` for actual interfaces that are implemented by classes or similar and are important programmer instructions/contracts, usually to enforce a design pattern.
  - These must be named exports and each should have their own file: in `src/types/` when public facing, otherwise in an internal folder.
  - These should have good TSDOC documentation, eg. its purpose, what problem it solves, what it enforces, how to use it.
  - Mention any used design patterns by NAME, eg. "This interface is used to enforce the Factory design pattern".

#### Import/Export Patterns

- **`src/`**: All source code files should be placed in the workspace's `src/` directory.
- **`src/index.ts`**: The `src/index.ts` of a lib is an auto-generated barrel file (`yarn dk cleanup`): it re-exports every file directly in `src/` and in `src/types/` by the name of the file and nothing else of it (`export { foo } from './foo'`, `export type { Foo } from './types/Foo'`), and nothing of any other folder of `src/`, which is internal to the lib. It also writes the `exports` of the lib's package.json, one entry for each of those files, and the test of the index, `src/tests/index.test.ts`.
- **exports**: Every file of a lib, public or internal, exports exactly one name, the name of the file, by name and never as a default export: `export function foo` in `foo.ts`, imported as `import { foo } from './foo'`. A type or helper that is not the name of the file is not exported from it. ESLint fails on a default export in `libs/*/src`, and `yarn dk cleanup` on any other export beside the name of the file.
- **public API files**: A file directly in `src/` or `src/types/` is public facing: a value (function, class, const, enum) in `src/`, a type (interface, type alias) in `src/types/`. `yarn dk cleanup` fails on a file that breaks this, or that exports nothing.
- **PascalCase naming exception**: Functions that are constructor-like (return other functions, often validators) should use PascalCase naming to indicate their constructor semantics, e.g., `IsLength()`, `IsFileExt()`.
- **internal files**: A file in a folder of `src/` other than `types/` (such as `src/internal/`) is internal to the lib and exports one name, the name of the file, or nothing.
- **side-effect entries**: A file that is loaded for what it does, and exports nothing, is an internal file that the `sideEffects` of the lib's package.json names: `"sideEffects": ["./src/internal/enable.ts"]`. `yarn dk cleanup` exports it by the name of the file (`@bemoje/stacktrace/enable`), and the build makes it a file of its own that takes the lib from the index, so the lib loads once. Helpers, utils, internal types and other internal objects stay in the file they are used in and are not exported, unless:
  - If used in multiple files, move it to a new file of its own in such a folder (an internal type in the folder of the file it came from, never in `src/types/`, which is public), named as it and exporting it by name. `src/index.ts` does not re-export it.
  - If internal helpers need unit testing (should not be the case as it indicates bad untestable design), either refactor to more testable design or otherwise move it to a new file in such a folder, export it by name and create test file matching that filename.

**Example `libs/` directory refactoring**

```typescript
// src/one.ts: one export, the name of the file. Not `two`, which has a file of its own.
export function one() {
  internalHelperUsedInOnlyOneFile()
  internalHelperUsedInMultipleFiles()
  internalHelperThatNeedsUnitTests()
}

// stays in one.ts. no export.
function internalHelperUsedInOnlyOneFile() {}

// src/two.ts: one export, the name of the file.
export function two() {
  internalHelperUsedInMultipleFiles()
  internalHelperThatNeedsUnitTests()
}

// src/internal/internalHelperUsedInMultipleFiles.ts: its own file, exported from there by name. Not in src/index.ts.
export function internalHelperUsedInMultipleFiles() {}

// src/internal/internalHelperThatNeedsUnitTests.ts, and its test file of the same name. Not in src/index.ts.
export function internalHelperThatNeedsUnitTests() {}

// src/internal/Options.ts: an internal type used by one.ts and two.ts has its file in the same folder, not in src/types/.
export type Options = { verbose: boolean }
```

### Test Patterns

```typescript
import { describe, expect, it } from 'vitest'
import assert from 'node:assert' // use node-native assert for example code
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

<!-- EXPORTED_MODULES_START generated, overwritten -->

- [**libs/array**](/libs/array/README.md): Array manipulation and table processing utilities for TypeScript.
- [**libs/cli**](/libs/cli/README.md): A type-safe CLI framework for building command-line interfaces with typed arguments, options, subcommands, and auto-generated help - without execution coupling.
- [**libs/cli-config**](/libs/cli-config/README.md): The config command of a CLI: edit the config file, see where it is, list its history, restore a copy and reset it.
- [**libs/composition**](/libs/composition/README.md): Class composition utilities for views, proxy-based inheritance, object inspection, and parent-child relationships.
- [**libs/config**](/libs/config/README.md): Configuration file management with JSON persistence and TypeBox schema validation.
- [**libs/crypto**](/libs/crypto/README.md): Encryption, decryption, and string hashing utilities built on the Web Crypto API, for node and the browser.
- [**libs/date**](/libs/date/README.md): Lightweight date and time utilities for formatting, time-unit conversion, and duration measurement.
- [**libs/decorators**](/libs/decorators/README.md): TypeScript decorators for lazy property initialization and method memoization.
- [**libs/eslint**](/libs/eslint/README.md): Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.
- [**libs/fn**](/libs/fn/README.md): Higher-order function utilities for argument binding, context manipulation, spying, and method wrapping.
- [**libs/fs**](/libs/fs/README.md): File system utilities for reading, updating, and managing files and directories.
- [**libs/is**](/libs/is/README.md): Type checking and validation utilities with composable validators and detailed error reporting.
- [**libs/iter**](/libs/iter/README.md): Utility functions for working with iterables, especially map-like key-value pair structures.
- [**libs/map**](/libs/map/README.md): Extended Map class and utilities for sorting, filtering, mapping, and managing key-value data.
- [**libs/monorepo**](/libs/monorepo/README.md): Monorepo workspace management, package discovery, and TypeScript code processing utilities.
- [**libs/node**](/libs/node/README.md): Node.js utilities for logging, timing, streams, terminal output, and system monitoring.
- [**libs/number**](/libs/number/README.md): Number formatting, rounding, and mathematical utilities.
- [**libs/object**](/libs/object/README.md): Comprehensive object manipulation utilities for property definition, traversal, filtering, mapping, prototype chains, and descriptor management.
- [**libs/os**](/libs/os/README.md): Operating system detection and platform-specific utilities.
- [**libs/path**](/libs/path/README.md): Cross-platform path utilities extending upath with validation, manipulation, and inspection helpers.
- [**libs/profiler**](/libs/profiler/README.md): Performance profiling utilities for measuring execution time of functions, class methods, and modules.
- [**libs/prompt**](/libs/prompt/README.md): Terminal prompts that @inquirer/prompts does not have: a checkbox narrowed by typing, and keyword search for its search prompt.
- [**libs/queue**](/libs/queue/README.md): Async task queue with dependency resolution, priority scheduling, and concurrency control.
- [**libs/regex**](/libs/regex/README.md): Regular expression execution with the details of every match: index, groups, line and column.
- [**libs/run**](/libs/run/README.md): Execa with targets: a program, a file by its extension, the bin of a package, a script, or bash, sh, PowerShell, cmd or node code, with args never escaped by hand, hidden, its whole tree ended when it is stopped, and Ctrl+C given to whom it is asked.
- [**libs/stacktrace**](/libs/stacktrace/README.md): Beautiful, color-formatted stack trace output for Node.js errors with syntax-highlighted file paths and structured error properties.
- [**libs/string**](/libs/string/README.md): String manipulation utilities for casing, wrapping, line processing, and character analysis.
- [**libs/table**](/libs/table/README.md): Utilities for tables of data: rows of objects, 2D arrays and CSV headers.
- [**libs/tags**](/libs/tags/README.md): Typed tags for paths: each tag a glob, a list of globs, or made of other tags; a list of paths tagged once, asked by small queries, and said as globs where a tool needs patterns.
- [**libs/tasks**](/libs/tasks/README.md): A small task runner: tasks that declare the files they read and write, skipped when nothing they read changed, run in an order found from those files.
- [**libs/template**](/libs/template/README.md): A TypeScript template engine with schema validation and pluggable rendering strategies.
- [**libs/terminal**](/libs/terminal/README.md): Terminal utilities for interactive prompts, tables and display management.
- [**libs/tschema**](/libs/tschema/README.md): TypeScript schema validation utilities based on TypeBox.

<!-- EXPORTED_MODULES_END -->
