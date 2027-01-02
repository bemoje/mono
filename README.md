# <!-- REPO_NAME_START generated, overwritten -->mono<!-- REPO_NAME_END -->

<!-- REPO_DESCRIPTION_START generated, overwritten -->

TypeScript utility libraries and CLI apps monorepo. The public ones are published to npm, the libraries under the @bemoje scope.

<!-- REPO_DESCRIPTION_END -->

## Quick reference

- **Gates**: `yarn precommit` before a commit, `yarn prepush` before a push, `yarn prepublish` before a release ([Gates](#gates)). One test file: `yarn vitest run <file> --reporter=agent` ([Tests](#tests)).
- **What gets a test**: in the workspaces of `dev/`, only what the [Test scope](#test-scope) names; every other workspace in full.
- **A test file**: in `tests/` of its workspace ([Tests](#tests)); `describe` by the function's `name`, an `examples` block of `assert` for a use that is not obvious, then the cases ([Test patterns](#test-patterns)).
- **Exports**: one export a file, named as the file; a lib's public API is the files directly in `src/` and `src/types/` ([Exports](#exports)).
- **Docs**: [TSDoc](#tsdoc) is minimal; a README holds what a developer needs ([README files](#readme-files)).
- **A new dependency**: first check whether a lib of the repo has it ([New dependencies](#new-dependencies)).
- **What a file is**: its tags, from `yarn dk report tags` or `yarn dk report files` ([Asking the tags](#asking-the-tags)).
- **Config**: [`repo.config.ts`](/repo.config.ts) is the one place of every path, name and glob: where things are, how a file is named, what a file is, what each tool works on, which dependencies are held ([Config](#config)).

## Table of Contents

<!-- TOC_START generated, overwritten -->

- [mono](#mono)
  - [Quick reference](#quick-reference)
  - [Table of Contents](#table-of-contents)
  - [Getting started](#getting-started)
  - [Commands](#commands)
    - [Scripts](#scripts)
    - [Gates](#gates)
    - [Devkit commands](#devkit-commands)
  - [Code](#code)
    - [Exports](#exports)
    - [Type definitions](#type-definitions)
    - [TSDoc](#tsdoc)
    - [README files](#readme-files)
  - [Tests](#tests)
    - [Test scope](#test-scope)
    - [Test patterns](#test-patterns)
    - [Test coverage](#test-coverage)
  - [Dependencies](#dependencies)
    - [Strict version sync](#strict-version-sync)
    - [Holds](#holds)
    - [New dependencies](#new-dependencies)
  - [Config](#config)
    - [Tags](#tags)
      - [Asking the tags](#asking-the-tags)
  - [Workspaces](#workspaces)
    - [Apps](#apps)
    - [Dev workspaces](#dev-workspaces)
    - [Libraries](#libraries)
    - [Lib layout](#lib-layout)
    - [Platform](#platform)

<!-- TOC_END -->

## Getting started

1. Install Node 24 or later (`engines` of [`package.json`](/package.json)) and bash, which the [gates](#gates) need. Yarn fetches native packages for Windows and Linux only (`supportedArchitectures` of [`.yarnrc.yml`](/.yarnrc.yml)).
2. `corepack enable` gives the Yarn that `packageManager` of `package.json` pins. Then `yarn install`, and `yarn precommit` to see that all passes. An install fails, naming the link, when what it writes (`node_modules`, `.yarn`, a `package.json`...) is a link or behind one ([`yarn.plugin.ts`](/yarn.plugin.ts)). The first install, and one that raises Playwright, also downloads its Chromium, which the [browser tests](#test-scope) run, to a directory of the machine outside the repo. Offline it only warns: `yarn workspace @bemoje/work download-browser` gets it later.

## Commands

### Scripts

The scripts of the root [`package.json`](/package.json), beside the [gates](#gates):

- `yarn ts <file>`: run a TypeScript file.
- `yarn dk`: [devkit](/dev/devkit), the one tool of the repo: builds, publishing, checks and fixes, reports and the READMEs ([Devkit commands](#devkit-commands)).
- `yarn work`: works with Claude Code ([work](/dev/work)).
- `yarn vitest`: vitest, started so that a directory written in another case (`c:` for `C:`) does not fail every test ([`vitest.ts`](/dev/devkit/src/vitest.ts)).
- `yarn bfind`: fast search of file paths and content ([bfind](/apps/bfind)).
- `yarn gateLog`: follow the log of the gate that runs now ([work](/dev/work#commands)).
- `yarn startWorkApp`: open [the site of the work app](/dev/work#the-site).

`bash scripts/gitCleanup.sh` ([`gitCleanup.sh`](/scripts/gitCleanup.sh)) says what would clean the git state of the repo without losing anything: tracking refs, worktree records, merged branches, `git gc`. A step that is not safe right then is skipped, saying why. `--apply` does it, and with `--now` unreachable objects go at once. [/release](/.claude/commands/release.md) ends by running it with `--apply`.

### Gates

- `yarn precommit`, before a commit: the cleanup (which fails on a file that has the word `folder` in its text or its name), missing dependencies, constraints, ESLint, Prettier, the changesets (it fails while a published workspace needs one, uncommitted changes included, so write the changeset first), the typecheck (which also fails on an import of what this checkout does not have, as a worktree inside the main checkout finds it there), and the tests that the changes since the last commit affect. It rewrites files, so commit after it.
- `yarn prepush`, before a push: `precommit` with the install, the [examples](#tsdoc) that the changes affect (it writes the links to them), the check that every generated part of a [README](#readme-files) is current (it writes none: `yarn dk readme` does), knip, the search for dead files (a file that nothing uses but its own tests), the platform check and the search for tests that are not written yet (`it.todo`), and the tests that the changes affect: on `dev` and `main` those since the last push, on any other branch all that its pull request brings into `dev`, pushed or not (since the commit it has in common with `origin/dev`). With no upstream, or no `origin/dev`, every test runs.
- `yarn prepublish`, before a release, once `prepush` passes: `prepush` with the caches cleared, all the examples, and all the tests, with coverage.

Each gate is a bash script of [`scripts/`](/scripts) with the exact list, one step a line: [`precommit.sh`](/scripts/precommit.sh), [`prepush.sh`](/scripts/prepush.sh), [`prepublish.sh`](/scripts/prepublish.sh). So a gate needs bash, which [Git for Windows](https://gitforwindows.org/) gives. Each `yarn <gate>` runs its script through [`yarn work gate`](/dev/work#commands), which records the run, prints what it says and writes its log; a gate is run plain. A gate runs its steps in order, the install by [`yarn work gate-install`](/dev/work#commands) and the rest by `yarn dk run`, stopping at the first that fails: first those that rewrite files (each fixes what it can; there is no `--fix`), then those that only check. It takes the tree between the two, prints `rewrote:` with the files the first steps changed, and fails, naming the files, when the tree differs at the end; a step that rewrites goes before that. Each step has a time limit, 10 minutes unless [`repo.config.ts`](/repo.config.ts) gives another: past it, the step is stopped with every process it started, and the gate fails, also when something of it does not stop.

The one flag, `yarn precommit --debug`, goes by [`flags.sh`](/scripts/flags.sh) to every step, which then prints in full what it holds back (the ESLint summary, vitest's report). On a terminal a gate shows everything as it happens, in color; else one line a step, and for a failed one its last 40 lines and the path of the log, or everything with `--debug`.

A warning of ESLint fails no gate. The rules against a directive for a whole file run a second time with inline config off, so no comment turns them off.

ESLint lints a file that had a message every run, and one that came out with no message only when something that can alter its result changed since (the stamps are in `.cache/eslint/`):

- the file, a file it imports however deep (imports of types too), or the package.json of their workspace;
- a file of the same name;
- a global input (the lint config and what it imports, the root package.json, a tsconfig, the lockfile, a global declaration): then every file.

`git push` also backs up two repos of their own, which mono ignores: the source of the [playground](/dev/playground) (`play`) and [`.work/`](/dev/work#state) (`work`). The `pre-push` hook of [`.githooks/`](/.githooks), which `yarn install` turns on, commits and pushes them. It never stops the push.

### Devkit commands

`yarn dk --help` lists them with their aliases, and `yarn dk <command> --help` says the rest. [Devkit's README](/dev/devkit/README.md) explains builds, `run` and changesets.

<!-- DEVKIT_COMMANDS_START generated, overwritten -->

- `config` - Open repo.config.ts in the editor.
- `run` - Run several commands in one process, in order, and stop at the first that fails.
- `create-libs-workspace` - Create a new library in the libs directory.
- `import-libs` - Insert the imports of the libs that a file uses and does not have.
- `clear-node-modules` - Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.
- `backup` - Commit and push the playground's source and .work/, git repos of their own.
- `cleanup` - Run repo quick cleanup jobs
- `missing-dependencies` - Add each imported package that package.json does not list (yarn add).
- `constraints` - Bring every workspace to the highest range of a package that any workspace declares (yarn constraints --fix).
- `run-examples` - Run the example files of the libs, and link each from the TSDoc of what it shows.
- `readme` - Write each part of a README that is out of date.
- `clear-caches` - Delete the cache directory of the repo.
- `eslint` - Lint the repo with eslint, fixing what it can.
- `prettier` - Format the repo with prettier, and list the files it changed.
- `typecheck` - Typecheck the repo, .vue files included.
- `knip` - Find unused files, exports and dependencies with knip.
- `dead-files` - Fail while a file of a workspace is dead: nothing uses it but its own tests.
- `platform-check` - Check that the platform-neutral libs reach nothing of node, and that the files that cannot import repo.config.ts agree with it.
- `todo-tests` - Fail while a test is it.todo.
- `vitest` - Run the tests: those a change affects, all of them with coverage, or selected files.
  - `run` - Run selected test files
  - `precommit` - Run the tests that the changes since the last commit affect.
  - `prepush` - Run the tests that the changes since the last push affect, on a work branch all its changes.
  - `prepublish` - Run all the tests with coverage, and check that every file is covered in full.
  - `open-coverage` - Open the coverage report of the last run with coverage.
- `start-work-app` - Start the site of the work app, and open it in the browser.
- `report` - Print a report on the repo: its config, files, imports, exports or lines of code.
  - `tags` - Print every tag with its globs and number of files, or the tags of given files.
  - `tools` - Print each tool with the query of its files and their number.
  - `workspaces` - Print each workspace with its kind and package name.
  - `files` - Print the files of the repo that a query of tags selects.
  - `import-statements` - Print an import statement for each value export of every lib, by its package name.
  - `imported-files` - List the most imported files across the repo.
  - `file-deps` - Print what the given files import, followed through the repo, and which files import them, directly or through others.
  - `pkg-deps` - Print, per workspace, the workspaces and packages it depends on, and the workspaces that depend on it.
  - `node-deps` - List all imported built-in node dependencies for each workspace.
  - `count-lines` - Count lines of code in the repo.
  - `lint-times` - Lint every file with no cache and print the rules that take the most time.
  - `unused-exports` - List the exports of libs that no file imports, and the files of workspaces that only their own tests use.
  - `lib-exports` - List all available modules and their exports from the libs directory.
  - `changed` - Print the files changed since the last commit or push, and the tests the gate runs for them.
  - `npm` - Print each published workspace: its version here, the latest on npm, and how they compare.
  - `outdated` - List the dependencies of every workspace that have a newer version, by npm outdated.
  - `packages` - Print each package the repo depends on, with its ranges and who declares each.
  - `builds` - Print, for each lib and app that is not private, whether .dist holds a current build.
  - `tests-of` - Print the tests that run for a change to the given files.
  - `playground-file-ages` - List the files of the playground's source with their ages in days, the youngest first.
  - `write` - Make reports and store each as a JSON file in .dist/reports, for the work site.
- `build` - Build each selected lib and app in its dist directory.
- `publish` - Publish each selected workspace to npm, each after those it depends on.
- `workspace` - Run a command of the package manager in one workspace.
- `workspaces-parallel` - Run a command of the package manager in the selected workspaces, in parallel.
- `workspaces-sequential` - Run a command of the package manager in the selected workspaces, one at a time.
- `changeset` - From a change to a new version on npm, one step per command.
  - `status` - 1. What is unreleased, what has a changeset, what would go wrong.
  - `check` - Fail while a published workspace needs a changeset, or a changeset cannot be applied.
  - `rebundle` - 2. Write the changeset for the apps that only carry a changed lib.
  - `add` - 3. Write a changeset.
  - `seen` - 3. Mark changes that alter nothing that is built or published as seen: no changeset.
  - `plan` - 4. The versions that the changesets add up to.
  - `version` - 5. Apply them: bump versions, write CHANGELOG.md, delete the changesets.

<!-- DEVKIT_COMMANDS_END -->

## Code

The source code of a workspace is in its `src/`, but for [examples](#tsdoc) and the site of the work app, in `site/`.

### Exports

- **One export a file.** Every file of a lib, public or internal, exports one name, the name of the file, never as a default: `export function foo` in `foo.ts`, imported as `import { foo } from './foo'`. ESLint fails on a default export in `libs/*/src`, `yarn dk cleanup` on an export that is not the name of the file.
- **Public files** are directly in `src/` (a value: function, class, const, enum) or `src/types/` (a type: interface, type alias). `yarn dk cleanup` fails on one that breaks this or exports nothing.
- **Internal files** are in any other directory of `src/`, such as `src/internal/`. Each exports its own name or nothing.
- **The index**, `src/index.ts`, is written by `yarn dk cleanup`: it re-exports each public file by its name and nothing else of it (`export { foo } from './foo'`, `export type { Foo } from './types/Foo'`). Cleanup also writes the `exports` of the lib's package.json, one entry a public file, and the test of the index, `tests/index.test.ts`.
- **A helper**, an internal type or other internal thing that one file uses stays unexported in it, or has a file of its own under `internal/`. Used by several files, it gets an internal file of its own, named as it; an internal type goes in the directory of the file it came from, never in `src/types/`. One that needs a test of its own points to a design to fix; when it stays, it gets an internal file and a test file of the same name.
- **A side-effect entry** is an internal file that is loaded for what it does and exports nothing:
  - the lib's package.json names it in `sideEffects`: `"sideEffects": ["./src/internal/enable.ts"]`;
  - `yarn dk cleanup` exports it by the name of the file: `@bemoje/stacktrace/enable`;
  - `sideEffects` of the published package.json names its built file, so that no bundler leaves it out.
- **The build** (`yarn dk build`) makes a file of each public file and each side-effect entry, which import each other: a program loads only what it imports, and once. What several of them use of the internal files is in files they share. It fails when an import of one name, from its subpath or the index, takes more code than its source needs. The declarations are all in that of the index.

Where each helper goes:

```typescript
// src/one.ts: one export, the name of the file; a helper used only here may stay, with no export
export function one() {
  helperOfOneFile()
  helperOfSeveralFiles()
  helperWithItsOwnTest()
}
function helperOfOneFile() {}

// src/internal/helperOfSeveralFiles.ts: two.ts uses it too, so a file of its own; not in src/index.ts
export function helperOfSeveralFiles() {}

// src/internal/helperWithItsOwnTest.ts, tested by tests/internal/helperWithItsOwnTest.test.ts; not in src/index.ts
export function helperWithItsOwnTest() {}

// src/internal/Options.ts: an internal type that one.ts and two.ts use, not in src/types/
export type Options = { verbose: boolean }
```

### Type definitions

- **`type`** for the shape of data: ESLint fails on an `interface` for it ([`no-data-interface`](/dev/eslint/README.md#no-data-interface)).
- **`interface`** for a contract that classes or the like implement, usually to enforce a design pattern. Each is a named export in a file of its own (in `src/types/` when public, otherwise in an internal directory), with TSDoc of its purpose, the problem it solves, what it enforces and how to use it.

### TSDoc

A comment says what the code cannot: why, a consequence, a constraint from outside. It names code only as the lint can resolve it, so that a rename which would leave it false fails the lint: in backticks or as a `{@link Name}`, a parameter, a member of the same class or type, or what the file declares or imports. It names no file.

- **Only on exports**: a block comment is the TSDoc of an export or of a part of one ([`tsdoc-only-on-exports`](/dev/eslint/README.md#tsdoc-only-on-exports)). Everything else is a `//` comment, on a short line ([`max-comment-line-length`](/dev/eslint/README.md#max-comment-line-length)).
- **Minimal**: the reader knows node, JS and TS. Leave out what the code, the types or the IDE show.
- **No `@param`**: what is to be said of a parameter is the TSDoc on the parameter, which the IDE shows the same. The other tags: [`tsdoc-tags`](/dev/eslint/README.md#tsdoc-tags).
- **Directives**: `eslint-disable-next-line` with the names of its rules, which needs a reason only where the message of the rule asks for one, and `@ts-expect-error`, which needs none.
- **An example** is there only when the use is not obvious. One of up to five lines is a fenced code block in the TSDoc, also on a member of a class or a type ([`max-tsdoc-example-lines`](/dev/eslint/README.md#max-tsdoc-example-lines)). One that is longer, or that must run, is a file: `examples/<name>.example.ts` of the lib, the code as a user writes it, which imports what it shows from `../src/` and everything else from its package. It runs from the repo root, in [`prepush`](#gates) when a change affects it, so it is fast and safe: no network, nothing written outside a temp directory. [`yarn dk run-examples`](/dev/devkit/README.md#usage) runs it and links it from the TSDoc, and the build writes its code there as an `@example`.

In TSDoc and READMEs leave out facts, not words: every sentence has a subject and a verb, and the first says what the thing is for.

1. The first sentence says what the thing is for, in words a user of the library knows.
2. Then comes when to use it, with two to five lines of code where that is shorter than saying it.
3. Then come order and limits, each in its own sentence.
4. Every sentence has a subject and a verb. A field may be a noun phrase: "The flag as it was typed."
5. The thing is named: "The middleware of the root is outermost", not "those of the root run outermost".
6. One idea has one word. A term is explained where it is first used.
7. What it throws, and when, goes in `@throws`.
8. Edge cases go last, or in a test. What the type says is left out.

The lint fails on a comment that names code it cannot resolve, a file, an address, or a command or package of the repo, and on a code block of more than five lines in a TSDoc. It warns of what else it sees: [the rules about comments](/dev/eslint/README.md#the-rules-about-comments). Which files each holds for is in [`eslint.config.ts`](/eslint.config.ts).

### README files

A README holds what a developer needs: concepts, lists and other documentation. It leaves out details of the implementation, which go stale and which the code shows. What only an LLM needs is in [`CLAUDE.md`](/CLAUDE.md). The parts marked as generated are written by `yarn dk readme`, from their source: a command's summary, a package.json description, the help of the commands of an app.

## Tests

Vitest runs the unit tests. One test file: `yarn vitest run <file> --reporter=agent`. The gates run [the tests that a change affects](#gates), found from the imports of each test; what they print is in [devkit's README](/dev/devkit/README.md#usage).

The test files of a workspace are in its `tests/`, with what only they use. The directories of `src/` repeat under it: the test of `src/internal/x.ts` is `tests/internal/x.test.ts`, and several tests of one source are `<source>.<part>.test.ts`. ESLint refuses a test file anywhere else.

A test removes its temp directory with [`removeWhenFree`](/libs/fs/README.md), in a hook or `onTestFinished`: node's own removal gives up at once on a file that a child process of Windows still holds. [`no-removal-without-waiting`](/dev/eslint/README.md#no-removal-without-waiting) holds it.

### Test scope

The [dev workspaces](#dev-workspaces) exist to work on this repo, and are tested to this scope. Every other workspace is tested in full.

1. **Important logic** is tested where a bug could go unnoticed and become a real problem for the published packages, or be really hard to find.
2. **The gates, the build and the release pipeline** are tested, so we know they work, and so is what says the repo config is correct.
3. **Nothing else**: not a trivial helper, formatting or wording, the look of a page, a report, or a test that only repeats the implementation.
4. **A unit test** gives a function its input and checks what comes back. It uses no network and starts no process but git and bash, through a helper of the tests; a mock stands at any other such boundary. In `dev/devkit` it makes no file or directory either; in `dev/work` it may make a temp directory, as its events are a file. Reading the repo's own config files (`package.json`, `repo.config.ts`) is allowed.
5. **A browser test**, in `tests/browser/` of a dev workspace that has a site, opens the site in the Chromium of Playwright against a temp repo with seeded state and checks that a place works: it opens with no error, shows what was seeded, and its one action lands. Few and small, about one a place; never against the live `.work`; nothing of how a page looks.
6. **A gate** is tested by unit tests of the logic of each step, and by [`gates.test.ts`](/dev/devkit/tests/gates.test.ts), which reads the scripts of the gates and checks that each names its steps in order and records its own pass. No test runs a whole gate.

### Test patterns

```typescript
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { functionToTest } from '../src/functionToTest'

// by name: renaming the function in the IDE renames the suite. A title is a string where the function has another
// `name`, or is loaded after a mock
describe(functionToTest.name, () => {
  // for a use that is not obvious, kept up to date by the test: node's assert inside, expect only around them
  it('examples', () => {
    expect(() => {
      const one = 1
      assert.deepStrictEqual(one, 1, 'one' /* a short reference, not a description */)
    }).not.toThrow()
  })

  describe('a meaningful group', () => {
    it('should ...', () => {})
    it('should handle edge case one', () => {})
  })
})

// a class: the same, a suite named by the method it tests; no method needs a suite of its own
describe(ClassToTest.name, () => {
  describe('constructor', () => {})
  describe(ClassToTest.prototype.methodName.name, () => {})
})
```

### Test coverage

`yarn dk vitest prepublish` (in `yarn prepublish`) runs every test with coverage, and fails naming each file that is not covered in full. Covered is the source of each lib, as `tools.vitest.coverage` of [`repo.config.ts`](/repo.config.ts) says. The report is written to `.dist/coverage/`, next to the builds; `yarn dk vitest open-coverage` opens it.

Coverage does not see a type, so `yarn dk cleanup` fails on a type of `libs/types` with no test file of its name: `tests/types/<Name>.test.ts`, with `expectTypeOf`.

## Dependencies

### Strict version sync

Every workspace, the root included, declares for a package the highest range that any workspace declares for it. Peer ranges and `workspace:` ranges are left alone. The [playground](/dev/playground) follows and never leads: it is set to that range, lowered too.

The rules are in [`yarn.config.ts`](/yarn.config.ts); `yarn.config.cjs` only loads it, as Yarn reads no TypeScript config. The gates apply them with `yarn dk constraints` (`yarn constraints --fix`): it writes the ranges, says which, and installs. It fails on what it cannot mend, such as two forms of one version (`^1.2.0`, `~1.2.0`): make them one by hand.

### Holds

A dependency that is not raised past a version is an entry of `holds` in [`repo.config.ts`](/repo.config.ts): its name, the bound (`below`) and why. A hold is advice: no gate fails because of it.

- **Held without an entry**: a package that a `patch:` of the root `resolutions` pins, and a version that the peer range of an installed package forbids (read from `yarn.lock`).
- **`yarn dk report outdated`** lists the held in a group of their own, "Held", with why. A newer version below the bound is still offered; when `latest` is held, the highest version allowed is offered beyond the range, as "raise to".
- **`yarn dk constraints`** warns, on stderr, for a workspace that declares a package of `holds` with a range that starts at or past the bound.

### New dependencies

Before adding a dependency, check whether one of the [libraries](#libraries) already does what you need: the repo keeps as few dependencies as it can, and no two that do the same thing. A process is started by [`@bemoje/run`](/libs/run/README.md) alone: no other source imports `child_process`, `cross-spawn` or `execa` to start one.

## Config

[`repo.config.ts`](/repo.config.ts) is the one place of every path, name and glob of the repo. It answers five questions, in this order:

1. **Where things are**: in the root (`root`), in a workspace (`workspace`, its directory by kind in `kinds`), in the build of a lib (`libBuild`).
2. **How a file is named**: `extnames`, `extnamePrefixes`.
3. **What a file is**: its [tags](#tags).
4. **What each tool works on**: `tools`, as queries of the tags. What starts a tool in devkit, and the tool's own config, take its files and paths from here.
5. **Which dependencies are held**: the [holds](#holds).

- **Stored reports**: [`yarn dk report write`](/dev/devkit/README.md#usage) stores the reports of the repo in `root.reports` (`.dist/reports/`).
- **Typed**: it is data that imports nothing at run time, so devkit and the configs of the root that are TypeScript import it (`import repo from '../../../repo.config.ts'`), and TypeScript checks it: a wrong name is an error, not a warning.
- **Not in other workspaces**: ESLint (`mono/repo-config` of [`eslint.config.ts`](/eslint.config.ts)) keeps any other workspace from importing it. Where a lib that stands on its own has a default that this repo names too, devkit hands it the name from the config.
- **No literal of it**: ESLint (`mono/root-names`) refuses a name of `root` written in a string, in the source of devkit, the TypeScript files of the root and the work app, which devkit hands the names it needs, and says where to read it. A name of letters alone (`scripts`) is not refused.
- **Checked where it cannot be imported**: `yarn dk platform-check` checks the files that cannot import it (`package.json`, the `tsconfig` files, `.gitignore`, `.yarnrc.yml`, `yarn.config.cjs`, `.vscode/settings.json`, `.claude/settings.json`) against it, and names both on a mismatch. What it checks in each: [`getCopiedNameProblems`](/dev/devkit/src/repo/config/getCopiedNameProblems.ts).

### Tags

A file is rarely one thing: `libs/fs/tests/getFileAge.test.ts` is a test, TypeScript, in a lib. So [`repo.config.ts`](/repo.config.ts) says what each file is by tags, a file has every tag that takes it, and a question combines them: `ts !test lib`.

- **A tag** is a glob, or a list of globs read in order as `.gitignore` is: a later match decides over an earlier one, and `!` in front takes the file out again. `<workspace>`, `<lib>`, `<app>` and `<dev>` in a glob stand for the directories of a workspace, a lib, an app and a dev workspace.
- **Made by devkit**: `ignored` (what `.gitignore` leaves out), `workspace`, `lib`, `app` and `dev` (what is in those directories).
- **Each has a use**: a tool, a config of the root or devkit asks for its files. Not every file has a tag.
- **Checked**: `yarn dk platform-check` fails on a tag that names a place with no file, and on a file tagged `temp` that git holds.

#### Asking the tags

- **In a terminal**: `yarn dk report tags` for every tag, or with files for the tags of each; `yarn dk report files` for the files of a query; `--help` on each says how.
- **In code**: [`@bemoje/tags`](/libs/tags/README.md), and [`getRepoTags`](/dev/devkit/src/repo/config/getRepoTags.ts) of devkit for the tags of this repo.

## Workspaces

The workspaces, found by the globs of `workspaces` in [`package.json`](/package.json):

<!-- WORKSPACES_START generated, overwritten -->

- lib (`libs/`): cli, cli-config, config, crypto, date, decorators, excel, fn, fs, is, iter, matrix, md, node, number, object, os, path, pdf, prompt, queue, regex, run, spreadsheet, stacktrace, string, table, tags, template, terminal, text, tschema, types
- app (`apps/`): bfind, linkedin-resume, open-repo, pkg-runner
- dev (`dev/`): devkit, eslint, playground, work

<!-- WORKSPACES_END -->

### Apps

<!-- APPS_START generated, overwritten -->

- [bfind](/apps/bfind/README.md) - Fast search of file paths and contents, printed or in an interactive prompt.
- [linkedin-resume](/apps/linkedin-resume/README.md) - A CLI tool to generate a LinkedIn resume in PDF, HTML, and Markdown formats.
- [open-repo](/apps/open-repo/README.md) - Finds a local repo by a few letters of its name and opens it in the editor.
- [pkg-runner](/apps/pkg-runner/README.md) - A CLI tool to run npm/yarn scripts with an interactive prompt to select which script(s) to run.

<!-- APPS_END -->

### Dev workspaces

In [`dev/`](/dev/): they run from their source and are never built or published. `yarn dk platform-check` fails on one that is not private, ESLint on a lib or an app that imports one.

<!-- DEV_WORKSPACES_START generated, overwritten -->

- [devkit](/dev/devkit/README.md) - Development utilities for the monorepo.
- [eslint](/dev/eslint/README.md) - Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.
- [playground](/dev/playground/README.md) - Scratch/dev workspace for experimentation.
- [work](/dev/work/README.md) - How work is done in this repo with Claude Code: laws, works, typed events, and their status as a text and as a page.

<!-- DEV_WORKSPACES_END -->

### Libraries

<!-- EXPORTED_MODULES_START generated, overwritten -->

- [**libs/cli**](/libs/cli/README.md): Build command-line apps with subcommands, typed arguments and options, and generated help. Parsing a command line runs nothing: you decide when the command runs.
- [**libs/cli-config**](/libs/cli-config/README.md): A config file for command-line apps built with @bemoje/cli: defaults for the options of each command, presets, and commands that open, check and restore the file.
- [**libs/config**](/libs/config/README.md): Configuration file management with JSON persistence and TypeBox schema validation.
- [**libs/crypto**](/libs/crypto/README.md): Encryption, decryption, and string hashing utilities built on the Web Crypto API, for node and the browser.
- [**libs/date**](/libs/date/README.md): Lightweight date and time utilities for formatting, time-unit conversion, and duration measurement.
- [**libs/decorators**](/libs/decorators/README.md): TypeScript decorators for lazy property initialization and method memoization.
- [**libs/excel**](/libs/excel/README.md): Read and write .xlsx files: every worksheet by its name, with typed cells.
- [**libs/fn**](/libs/fn/README.md): Higher-order function utilities for argument binding, context manipulation, spying, and method wrapping.
- [**libs/fs**](/libs/fs/README.md): File system utilities for reading, updating, and managing files and directories.
- [**libs/is**](/libs/is/README.md): Type checking and validation utilities with composable validators and detailed error reporting.
- [**libs/iter**](/libs/iter/README.md): Typed filter, map, reduce, sort, find, flatMap and more for arrays, objects, Maps, Sets and iterables, sync and async.
- [**libs/matrix**](/libs/matrix/README.md): Matrix functions on a plain number[][]: make, ask, walk, change and calculate, never changing the matrix they are given.
- [**libs/md**](/libs/md/README.md): Small functions for Markdown text: wrap and parse fenced code blocks, and write and parse tables.
- [**libs/node**](/libs/node/README.md): Node.js utilities for logging, timing, streams, terminal output, and system monitoring.
- [**libs/number**](/libs/number/README.md): Number formatting, rounding, and mathematical utilities.
- [**libs/object**](/libs/object/README.md): Object utilities: defining properties, walking an object in depth, reading own properties, typed copies, and the prototype and class chain.
- [**libs/os**](/libs/os/README.md): Operating system detection and platform-specific utilities.
- [**libs/path**](/libs/path/README.md): Cross-platform path utilities extending upath with validation, manipulation, and inspection helpers.
- [**libs/pdf**](/libs/pdf/README.md): Read the text of the pages of a PDF file, and split it into a file for each page.
- [**libs/prompt**](/libs/prompt/README.md): Terminal prompts that @inquirer/prompts does not have: a checkbox narrowed by typing, and keyword search for its search prompt.
- [**libs/queue**](/libs/queue/README.md): Async task queue with dependency resolution, priority scheduling, and concurrency control.
- [**libs/regex**](/libs/regex/README.md): Regular expression execution with the details of every match: index, groups, line and column.
- [**libs/run**](/libs/run/README.md): Execa with targets: a program, a file by its extension, the bin of a package, a script, or bash, sh, PowerShell, cmd or node code, with args never escaped by hand, hidden, its whole tree ended when it is stopped, and Ctrl+C given to whom it is asked.
- [**libs/spreadsheet**](/libs/spreadsheet/README.md): Spreadsheet utilities: read CSV files, and convert between column numbers, column letters and A1 notation.
- [**libs/stacktrace**](/libs/stacktrace/README.md): Beautiful, color-formatted stack trace output for Node.js errors with syntax-highlighted file paths and structured error properties.
- [**libs/string**](/libs/string/README.md): String utilities for lines, starts and ends, camel case words and chunked text.
- [**libs/table**](/libs/table/README.md): Utilities for tables of data: rows of objects, 2D arrays and CSV.
- [**libs/tags**](/libs/tags/README.md): Typed tags for paths: each tag a glob, a list of globs, or made of other tags; a list of paths tagged once, asked by small queries, and said as globs where a tool needs patterns.
- [**libs/template**](/libs/template/README.md): A TypeScript template engine with schema validation and pluggable rendering strategies.
- [**libs/terminal**](/libs/terminal/README.md): Terminal utilities for interactive prompts, tables and display management.
- [**libs/text**](/libs/text/README.md): Utilities for natural-language text.
- [**libs/tschema**](/libs/tschema/README.md): TypeScript schema validation utilities based on TypeBox.
- [**libs/types**](/libs/types/README.md): Advanced TypeScript type definitions and type-level utilities.

<!-- EXPORTED_MODULES_END -->

### Lib layout

Every lib in [`libs/`](/libs/) has the files below, and may have more. `CHANGELOG.md` comes with the first release, so a lib not yet released has none. What each directory of `src/` exports: [Exports](#exports).

```
libs/<package-name>/
├── CHANGELOG.md          # written by changesets
├── package.json          # no scripts: devkit builds and publishes the lib
├── README.md
├── tsconfig.json         # extends ../../tsconfig.json
├── tsup.config.ts        # spreads ../../tsup.config.ts, and adds only what the lib builds differently
├── examples/             # optional: <public file>.example.ts, the examples of its usage, and nothing else
├── src/
│   ├── index.ts          # the index, written by yarn dk cleanup
│   ├── *.ts              # the exported values
│   ├── types/*.ts        # the exported types
│   └── <directory>/**/*.ts  # internal: no export, but a side-effect entry
└── tests/                # the tests and what only they use, the directories of src/ repeating
    └── index.test.ts     # the test of the index, written by yarn dk cleanup
```

### Platform

A lib declares where it runs in its package.json: `"devkit": { "platform": "node" }` for node only, or `"neutral"` for anywhere, a browser too. The field is not published.

`yarn dk platform-check` fails when a lib declared `neutral` is tied to node, which it reads from the source:

- a source file imports a node built-in, also as a type;
- it imports a package from which a built-in is reached, as a browser bundler resolves it;
- its source does not typecheck without the types of node (`process`, `Buffer`, `NodeJS.Timeout`);
- it imports another lib that is tied to node, whichever file of it: a lib is tied as a whole.

A lib that declares nothing counts as node. The check warns with what ties it to node, or that it can be declared `neutral`, and never fails on it.
