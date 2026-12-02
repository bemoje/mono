# @bemoje/devkit

## 5.3.0

### Minor Changes

- 5ff342d: `build-lib` builds a lib as an ES module only: `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`, with no CommonJS files. The checks of the build change with it:

  - attw checks the packed package with its profile `esm-only`, so that `require()` resolving to an ES module is not counted a problem.
  - The built file is loaded by `import`, and by `require()` from CommonJS, as node 22.12 and later load an ES module. A lib that does not load with `require()`, such as one with top-level await, fails the build.
  - The published package.json declares `engines.node` with the range of the root package.json, and `changeset status` counts a change of the root's `engines` among what every build reads.

  `create-libs-workspace` writes a `tsup.config.mjs` that builds ESM only, without `cjsInterop`, `shims` and `noExternal` (which did nothing for a lib: every built file is the same without it), in the built-in template and in the template of `devkit.config.json`.

  A lib can import a type from one of node's own modules by its `node:` name (`import type { InspectOptions } from 'node:util'`): `build-lib` hands those names to tsup as external. The declaration build failed on such an import, since tsup only knows the names without `node:`.

- 0cc7c90: The finished builds and the coverage report are in one folder, `.dist` in the repo root:

  - `build-lib` and `build-app` still build and check in the workspace's `dist` folder. A build that passed every check is then moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>`; when Windows refuses the move because another program has a file open, it is tried again a few times before the build fails. The build of the version before is removed from `.dist` when a build starts, so a build that fails leaves nothing there that could pass for the new version; when it cannot be removed, the build fails with a message that names the folder. A build that failed stays in the workspace's `dist` folder, to be looked at.
  - A build is skipped as current when the build in `.dist` is one of the files as they are now.
  - `publish` publishes the build in `.dist`, and reads its version from there.
  - `clear-node-modules` removes `.dist`, and a `dist` folder that a failed build left in a workspace.
  - `build-readme` reads the coverage summary from the folder that `vitest.config.js` names for the report, as `missing-coverage-files` does. That is now `.dist/coverage` (it was `.coverage/html`).

- d5766c3: `clear-node-modules` takes `--dry-run`, which only lists what would be removed. It now also removes `.dist` (the finished builds and the coverage report), a `dist` folder that a failed build left in a lib or app, and the caches (`.cache`), next to the lock file and the `node_modules` folders of the repo and its workspaces. It no longer looks for `package-lock.json` files.

  `missing-coverage-files` now exits with 1 when a file is not covered in full, without `--check`: the option is on by default. `--no-check` only lists the files, as the command did before.

- 6fbd64a: New command `fix-all`: runs the fix commands one after the other, for every workspace: `fix-empty-files`, `fix-dash-chars`, `fix-workspace-imports`, `fix-index-ts` and `fix-missing-dependencies`. With `--yes` the two that ask before they change something do not ask.

  The `tsup.config.mjs` of a new lib has a comment line that names the type of its config.

- 02f1af7: `fix-index-ts` again keeps the `exports` of each lib's `package.json` up to date: `"."` for the index, and one entry for every other source file under its own name (`"./entriesOf": "./src/entriesOf.ts"`), so that a file can be imported by itself. A file that exports nothing gets an entry too, since the index leaves it out. The `package.json` is rewritten only when the entries differ.
- 3a316cb: New command `platform-check`: it checks the platform each lib declares in its package.json, `"devkit": { "platform": "node" }` or `"neutral"`, against what ties the lib to node, read from its source.

  - A lib is tied to node when a source file imports a node built-in (also as a type), when it imports a package from which a built-in is reached as a browser bundler resolves it, when its source does not typecheck without node's types (`process`, `Buffer`, `NodeJS.Timeout`), or when it imports from another lib that is tied to node.
  - It exits with 1 when a lib declared `neutral` is tied to node, with the files and the chain of imports that tie it, or when a declaration is not one of the two values.
  - A lib that declares nothing gets a warning and never fails the check: with what ties it to node, or that it can be declared `neutral`.

  `wow such-command` takes `--age` and `--friends` as optional again.

- 23e4133: devkit is the one command line of the repo:

  - New commands: `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes their builds, from `.dist` in the repo root, with NPM_TOKEN (`--dry-run`). A workspace is selected by its directory name, its path, its package name or a glob over any of them (`'libs/*'`), also comma-separated. They run in the one devkit process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary: built, skipped and why, failed; or published, already on npm, private, failed, not started. One build that fails does not stop the others. `publish` publishes a workspace after the selected ones it depends on, starts nothing new after a failure, and checks for pending version bumps once. `--force` builds even when dist is current; a private workspace is never built. An app is built as the `"devkit": { "build": { ... } }` field of its package.json says (`bundleDependencies`, `external`, `optionalImport`, `copy`), and a workspace needs no scripts.
  - `changeset status|rebundle|add|plan|version` is the changeset tool, and `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces: every word after the command goes to yarn as it is, and they start without loading the rest of the command line.
  - It loads only the command it runs, so it starts faster. `build-app` loads tsup only when it runs, and says so where tsup is not installed.
  - `fix-dash-chars` leaves the dist folders alone: it wrote into built files and their source maps.
  - `changeset`: a lib no longer needs a changeset for a change in a lib it uses, which it no longer carries; `rebundle` is for the apps, which do carry them. A change to an examples or benchmark file is not counted, the root's devDependencies are among what every build reads, and what every build reads follows from what the build commands import.

- e6ca1bd: The package.json that a lib is published with exports the subpaths that the lib's own package.json exports.

  - `@bemoje/monorepo`: `createLibPublishedPackageJson` writes `exports` for the package itself and for each subpath in the `exports` of the lib's package.json, all to the one built file, where it wrote `.` and `./*`. A lib that declares no `exports` gets the package itself only. `getPackageJsonPublishedFields` gives `exports` among the fields of a lib, so `getChangesetStatus` counts a change of it as unreleased.
  - `@bemoje/devkit`: `build-lib` writes that package.json, and `changeset status` counts a change in a lib's `exports`. `build-lib` also fails when the built file sets the names of its functions and classes with `__name(...)` calls, which stop a bundler from leaving out what a program does not use. tsup writes them when `emitDecoratorMetadata` is on in the tsconfig, which the tsconfig of this repo no longer has.

### Patch Changes

- cb14044: `build-readme` looks for the coverage summary before it writes anything. When the summary was missing, it had already rewritten the README of some libs by the time it failed, and left them unformatted.
- 4e5e55c: `create-libs-workspace`:

  - It writes the files of a new lib from the templates in `devkit.config.json`. It wrote the built-in templates, whatever the config file said.
  - The package.json of a new lib has a `publishConfig` with the npm scope, next to `"private": true`. The lib is published once `"private"` is taken out, under that scope.

- 14e5e69: `create-workspace` writes a new lib the way the existing libs are set up: a `tsup.config.mjs` that bundles from the single entry `src/index.ts`, a `build` script that runs through `tsx`, and an `npmPublish` script that calls `scripts/npmPublish.sh`. Before, it wrote the older per-file build, which no lib uses any more.
- 3a0f0d4: `tsconfig-paths` is no longer a dependency of the workspace: nothing used it. The published package never listed it, so nothing changes for whoever installs `@bemoje/devkit`.
- bbfe78a: - `fix-missing-dependencies` runs each command once, and asks once. With workspaces in both `libs` and `apps` it ran the commands for the libs a second time. With `--add-to-staged` it also ran the path of a package.json as if it were a command, which failed. When nothing is missing it no longer asks whether to run the commands.
  - `fix-index-ts` takes the libs to be the workspaces in `libs`. It took every folder in `libs`, and failed on one without a package.json.
  - devkit loads only the functions of `@bemoje/monorepo` that a command uses, so it starts faster.
- 7f1d2ce: `fix-missing-dependencies` adds a lib of the repo that a lib imports to its `dependencies` (`workspace:^`), and moves it there from `devDependencies`: a lib no longer carries a copy of the libs it uses. An app still gets it as a devDependency, because it bundles it.
- e86fa8e: - `fix-missing-dependencies` checks every lib and every app when none is named: it named `apps/package-runner`, which does not exist, so `pkg-runner` and `linkedin-resume` were never checked.
  - `missing-tsdoc-files`: a summary is no longer cut at an `@` inside it, an export is no longer found by a longer name that starts with its own, and the comment `// @ignore missing-tsdoc-files` exempts only the exports of its own file, where it exempted nearly every export of every lib.
  - `build-readme`: each export links to its own file (`thisify` linked to `dethisify.ts`), a README without both markers is an error (the list went to its top), and the descriptions of the packages come from the installed ones, so it works offline.
  - `fix-index-ts --add-to-staged` stages nothing when nothing changed, and stages each file as an argument of its own.
  - `fix-empty-files` leaves node_modules and dist alone.
  - `clear-node-modules` installs everything again, as it says.
- 84bfbf6: - `create-libs-workspace` names a new lib in the npm scope that the libs of the repo have (`@bemoje/<name>`), not after the name of the repo's root package.json, and its package.json has no `publishConfig.scope`.
  - `list-import-statements` prints each import with the name of the lib's package.json.
- 14e5e69: `build-readme` no longer counts lines of code: the placeholder `<!-- LINES_OF_CODE_TABLE -->` in `docs/readmeTemplate.md` is not filled in any more. A template that still has it keeps it as a comment, which does not show in the rendered README.
- 0219a3a: - The published package lists `typescript` as a dependency, next to `dependency-cruiser`. Installed by itself (`npx @bemoje/devkit`), `fix-missing-dependencies` and the `list-imported-...` commands found no dependency in any TypeScript file: dependency-cruiser reads TypeScript only with the `typescript` package installed beside it.
  - `missing-tsdoc-files`, `build-readme`, `list-import-statements` and `list-lib-module-exports` read what the libs export from their source, with TypeScript. They loaded every lib to find out, which ran the code of each and took several times as long.
  - `list-lib-module-exports` prints the kind of each export (`[function]`, `[class]`, `[variable]`, `[enum]`, `[namespace]`) where it printed the value, and `list-import-statements` lists the libs by name.
- f7d3cc4: - `create-libs-workspace --dryRun` writes nothing: it wrote tsconfig.paths.json and all five files of the lib.
  - `fix-workspace-imports` replaces a package name as it is (a dot in it matched any character), and says how many imports it fixed.
  - `missing-coverage-files` names each file from the repo root also where the coverage summary has the drive letter in another case, reads the summary from the folder that vitest writes it to in the repo root, and fails by its exit code, without ending the process at once.
- e7256b4: devkit finds the repo by the package.json that has `workspaces`, from the directory it is started in and up:

  - Every command works from any directory inside the repo. The repo root was the directory devkit was started in (or, run from source, a folder named `mono`), so from anywhere else a command failed or found nothing.
  - Outside a repo, `--help` and `--version` work, and a command says that there is no repo and exits with 1. devkit failed at startup there.
  - devkit.config.json is written by `config` and `create-libs-workspace` only. Every run of any command rewrote it.
  - `config` opens the file with the `openFileInIDE` command of devkit.config.json. It ran the built-in `code {{filepath}}`, whatever the file said.

- 0fbce8c: The builds and `changeset status` count `tsup.config.base.mjs` in the repo root as something every build reads, next to the root tsconfig files: a change to it makes every lib's build stale, and the status lists it. It is for a repo where the `tsup.config.mjs` of each lib spreads one shared base.
- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.

## 5.2.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, and the package is built with tsup, as the libraries are. What the command does is unchanged.

  - `@bemoje/devkit` and `linkedin-resume` now need Node 22.12 or newer: `execa` 10, `commander` 15 and `puppeteer` 25 do.
  - `linkedin-resume` and `pkg-runner` no longer install `esbuild`, and `pkg-runner` no longer installs `upath`: they were listed as dependencies but only used to build the package. `ansi-colors` is now part of the bundle of `linkedin-resume`, not installed next to it.

## 5.1.6

### Patch Changes

- 57dc2d8: The `tsup.config.mjs` that the template of a new lib writes imports `scripts/parseBarrelExportIndexFile.ts`: the helper is a TypeScript file now, where it was `parseBarrelExportIndexFile.mjs`.

## 5.1.5

### Patch Changes

- 551acf1: `build-readme` now also formats the `README.md` of every app, and no longer prints the output of the formatter.
- 551acf1: The package now includes a source map, and the command turns source maps on when it starts: the stack trace of an error names the line in the TypeScript source.

## 5.1.4

### Patch Changes

- 2b436e2: formatting

## 5.1.3

### Patch Changes

- ebad3dd: Use local workspace map dep

## 5.1.2

### Patch Changes

- Build pipeline performance

## 5.1.1

### Patch Changes

- fix build pipeline

## 5.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
