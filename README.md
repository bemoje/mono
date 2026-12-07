# mono

TypeScript utility libraries monorepo. Libraries are published to npm under the @bemoje scope.

This mono-repo also uses various custom repo management CLI tools, scripts and automated tasks.

### Status

**Libs Test Coverage**

| Metric    | Total | Covered | Percentage |
| --------- | ----- | ------- | ---------- |
| Lines     | 6422  | 6422    | 100%       |
| Functions | 2295  | 2295    | 100%       |
| Branches  | 4249  | 4249    | 100%       |

## Table of Contents

- [mono](#mono)
  - [Status](#status)
  - [Table of Contents](#table-of-contents)
  - [Apps](#apps)
  - [Scripts](#scripts)
    - [`devkit` CLI](#devkit-cli)
  - [Tags](#tags)
    - [Asking the tags](#asking-the-tags)
  - [Workspaces](#workspaces)
    - [Documentation](#documentation)
      - [TSDoc](#tsdoc)
  - [External Dependencies](#external-dependencies)
    - [Strict Version Sync](#strict-version-sync)
    - [Introducing New Dependencies](#introducing-new-dependencies)
    - [libs](#libs)
      - [Directory Structure](#directory-structure)
      - [Platform](#platform)
  - [Tests](#tests)
    - [Test Coverage](#test-coverage)
  - [Style Guide](#style-guide)
    - [Type Definitions](#type-definitions)
      - [Import/Export Patterns](#importexport-patterns)
    - [Test Patterns](#test-patterns)
  - [Libraries](#libraries)

## Apps

- [devkit](/apps/devkit/README.md) - Development utilities for the monorepo.
- [linkedin-resume](/apps/linkedin-resume/README.md) - A CLI tool to generate a LinkedIn resume in PDF, HTML, and Markdown formats.
- [pkg-runner](/apps/pkg-runner/README.md) - A CLI tool to run npm/yarn scripts with an interactive prompt to select which script(s) to run.
- [playground](/apps/playground/README.md) - Scratch/dev workspace for experimentation.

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

| Tag | What it is | Definition | Files |
| --- | --- | --- | --- |
| `ts` |  | `**/*.{ts,tsx,mts,cts}` | 1958 |
| `js` |  | `**/*.{js,mjs,cjs,jsx}` | 36 |
| `code` |  | `any: ts js` | 1994 |
| `declaration` | declarations | `**/*.d.{ts,mts,cts}` | 0 |
| `test` | vitest test suite (`.test.` or `.spec.`) | `**/*.{test,spec}.ts` | 667 |
| `example` | working, tested example usage: an example file anywhere, and the examples folder of a workspace | `**/*.example.* <workspace>/examples/**` | 30 |
| `benchmark` | benchmark files | `**/*.benchmark.*` | 0 |
| `temp` | can be deleted at any time with no harm; never in git | `**/*.temp.*` | 0 |
| `internal` | internal to a lib: in a folder of its src/ other than types/, so no export of it | `<lib>/src/*/** !<lib>/src/types/*` | 747 |
| `engine` | the engine that starts child processes: the only code that imports child_process, cross-spawn or execa | `libs/run/src/**` | 139 |
| `source` |  | `<workspace>/src/**` | 1958 |
| `sourceTs` | the TypeScript of the src folder of a workspace | `<workspace>/src/**/*.{ts,tsx,mts,cts}` | 1949 |
| `libSourceTs` | the TypeScript of the src folder of a lib | `<lib>/src/**/*.{ts,tsx,mts,cts}` | 1660 |
| `libPackage` |  | `<lib>/package.json` | 33 |
| `shipped` | what the build of a workspace publishes | `all: source not: test example benchmark temp config` | 1287 |
| `playground` | tried out by hand | `apps/playground/**` | 121 |
| `formatted` |  | `**/*.{ts,tsx,mts,cts,js,mjs,cjs,jsx,json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql,vue}` | 2235 |
| `docs` | for a reader | `**/*.md LICENSE` | 154 |
| `changeset` | a change to release (`yarn changeset`) | `.changeset/*.md !.changeset/README.md` | 50 |
| `prompt` | the prompt of a slash command of Claude Code | `.claude/commands/*.md` | 2 |
| `schema` | a JSON schema | `**/*.schema.json` | 1 |
| `lockfile` | the versions installed, written by yarn | `yarn.lock` | 1 |
| `package` |  | `package.json <workspace>/package.json` | 38 |
| `repo` |  | `repo.config.ts` | 1 |
| `yarn` |  | `.yarnrc.yml .env.yarn` | 2 |
| `git` |  | `.gitattributes .gitignore` | 2 |
| `typescript` |  | `tsconfig.json tsconfig.paths.json tsconfig.configs.json <workspace>/tsconfig.json` | 40 |
| `eslint` |  | `eslint.config.ts` | 1 |
| `prettier` |  | `prettier.config.ts` | 1 |
| `editorconfig` |  | `.editorconfig` | 1 |
| `vitest` |  | `vitest.config.ts` | 1 |
| `knip` |  | `knip.config.ts` | 1 |
| `tsup` |  | `tsup.config.base.mjs <workspace>/tsup.config.mjs` | 34 |
| `changesets` |  | `.changeset/config.json` | 1 |
| `husky` |  | `.husky/pre-commit` | 1 |
| `vscode` |  | `.vscode/settings.json .vscode/extensions.json .vscode/tasks.json` | 3 |
| `claude` |  | `.claude/settings.json .claude/settings.local.json` | 1 |
| `config` | configuration of a tool or of the repo: each file named as one (`.config.`), and those of each tool | `**/*.config.* any: package repo yarn git typescript eslint prettier editorconfig vitest knip tsup changesets husky vscode claude` | 128 |
| `ignored` | (devkit, from `.gitignore`) what the .gitignore of the root leaves out | `**/node_modules/** **/dist **/dist/** **/.dist **/.dist/** .yarn/sdks .yarn/sdks/** **/coverage **/coverage/** **/.coverage **/.coverage/** .yarn/install-state.gz .yarn/install-state.gz/** .claude/worktrees/**/* .claude/worktrees/**/*/** .claude/settings.local.json .claude/settings.local.json/** **/.eslintcache **/.eslintcache/** **/.notes/** apps/playground/src/** **/.next/** **/cache **/cache/** **/.cache **/.cache/** **/*.tsbuildinfo **/*.tsbuildinfo/** **/*.eslintcache **/*.eslintcache/** **/.env **/.env/** **/.env.* **/.env.*/** **/.npmrc **/.npmrc/** **/temp **/temp/** **/.temp **/.temp/** **/*.temp.* **/*.temp.*/** **/local **/local/** **/.local **/.local/** **/*.local.* **/*.local.*/**` | 118 |
| `workspace` | (devkit, from `package.json`) in a workspace: in a folder that the `workspaces` of the root package.json name | `{apps/devkit,apps/linkedin-resume,apps/pkg-runner,apps/playground,libs/array,libs/cli,libs/composition,libs/config,libs/crypto,libs/date,libs/decorators,libs/eslint,libs/fn,libs/fs,libs/is,libs/iter,libs/map,libs/monorepo,libs/node,libs/number,libs/object,libs/os,libs/path,libs/profiler,libs/prompt,libs/queue,libs/regex,libs/run,libs/stacktrace,libs/string,libs/table,libs/tags,libs/tasks,libs/template,libs/terminal,libs/tschema,libs/types}/**` | 2163 |
| `root` | (devkit, from `package.json`) in no workspace | `not: workspace` | 81 |
| `lib` | (devkit, from `package.json`) in a lib (`<lib>`) | `{libs/array,libs/cli,libs/composition,libs/config,libs/crypto,libs/date,libs/decorators,libs/eslint,libs/fn,libs/fs,libs/is,libs/iter,libs/map,libs/monorepo,libs/node,libs/number,libs/object,libs/os,libs/path,libs/profiler,libs/prompt,libs/queue,libs/regex,libs/run,libs/stacktrace,libs/string,libs/table,libs/tags,libs/tasks,libs/template,libs/terminal,libs/tschema,libs/types}/**` | 1847 |
| `app` | (devkit, from `package.json`) in an app (`<app>`) | `{apps/devkit,apps/linkedin-resume,apps/pkg-runner,apps/playground}/**` | 316 |
| `private` | (devkit, from `package.json` and `the package.json of each workspace`) in a workspace whose package.json says `"private": true`, which is not published | `{apps/playground,libs/tags,libs/tasks}/**` | 273 |
| `published` | (devkit, from `package.json` and `the package.json of each workspace`) in a workspace that is published: its package.json does not say `"private": true` | `{apps/devkit,apps/linkedin-resume,apps/pkg-runner,libs/array,libs/cli,libs/composition,libs/config,libs/crypto,libs/date,libs/decorators,libs/eslint,libs/fn,libs/fs,libs/is,libs/iter,libs/map,libs/monorepo,libs/node,libs/number,libs/object,libs/os,libs/path,libs/profiler,libs/prompt,libs/queue,libs/regex,libs/run,libs/stacktrace,libs/string,libs/table,libs/template,libs/terminal,libs/tschema,libs/types}/**` | 1890 |

### Asking the tags

- `yarn dk reports repo tags <file...>` prints the tags of each file (a path from the root; it need not be there).
- `yarn dk reports repo files <query...>` prints the files of a query: each word a tag, or `!tag` for the files without it, and tags joined by `+` for the files of any of them: `yarn dk reports repo files ts !test lib`, `yarn dk reports repo files source+config`. No word needs quotes.
- In code, `@bemoje/tags` asks them: `getRepoTags(root, config)` of `@bemoje/monorepo` gives the tags of a repo, `indexTags(tags, files)` tags the files once, and `filesTagged(index, 'ts', '!test', or('source', 'config'))`, `tagsOf(index, file)` and `untaggedFiles(index)` answer from it, and `isTagged(tags, file, 'test')` for any one file. `globsOf(tags, 'code', '!ignored')` gives the globs of a query as the tags write them, for a tool's config that takes globs only; for the files of two tags at once (`all`, `and`) there are none, and a tag that says them with one glob is declared (`libSourceTs`).

## Workspaces

Workspaces are discovered from glob patterns defined in [`package.json`](/package.json):

| Kind | Workspaces |
| --- | --- |
| lib | `libs/array`, `libs/cli`, `libs/composition`, `libs/config`, `libs/crypto`, `libs/date`, `libs/decorators`, `libs/eslint`, `libs/fn`, `libs/fs`, `libs/is`, `libs/iter`, `libs/map`, `libs/monorepo`, `libs/node`, `libs/number`, `libs/object`, `libs/os`, `libs/path`, `libs/profiler`, `libs/prompt`, `libs/queue`, `libs/regex`, `libs/run`, `libs/stacktrace`, `libs/string`, `libs/table`, `libs/tags`, `libs/tasks`, `libs/template`, `libs/terminal`, `libs/tschema`, `libs/types` |
| app | `apps/devkit`, `apps/linkedin-resume`, `apps/pkg-runner`, `apps/playground` |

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

- **es-toolkit**: A state-of-the-art, high-performance JavaScript utility library with a small bundle size and strong type annotations.
- **iter-tools**: The iterable toolbox
- **type-fest**: A collection of essential TypeScript types
- **upath**: A drop-in replacement / proxy to Node.js path, replacing \\ with / for all results & adding file extension functions.
- **fs-extra**: fs-extra contains methods that aren't included in the vanilla Node.js fs package. Such as recursive mkdir, copy, and remove.
- **ansi-colors**: Easily add ANSI colors to your text and symbols in the terminal. A faster drop-in replacement for chalk, kleur and turbocolor (without the dependencies and rendering bugs).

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

- [**libs/array**](/libs/array/README.md): Array manipulation and table processing utilities for TypeScript.
- [**libs/cli**](/libs/cli/README.md): A type-safe CLI framework for building command-line interfaces with typed arguments, options, subcommands, and auto-generated help - without execution coupling.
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
- [**libs/prompt**](/libs/prompt/README.md): Interactive terminal prompt utilities for Node.js with a fluent builder API.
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
