# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>`, from any folder of the repo: it works from the repo root. No workspace has scripts of its own.

- `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes them to npm. A build is made and checked in the workspace's dist folder; one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root, and `publish` publishes it from there. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build-lib string,array`, `yarn dk build-app 'apps/*'`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"] } }
  ```

- `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces. Every word after the command goes to yarn as it is.
- Each task (`apps/devkit/src/tasks`) is a command: `dk <task> [globs...]` is `dk run <task> [globs...]`, and `dk run` runs several at once. A task that starts a tool (tsc, knip, prettier, eslint, vitest) gives it the first option that is none of devkit's, and every word after it: `dk test libs/array -t 'a name'`. Such a run always runs, and leaves the record of what passed as it was.

## Help

```
Usage: devkit [cmd] [opts]

Development utilities for the monorepo.

Options:
  -D, --debug                                                  Display debug information

Command Options:
  -h, --help                                                   Display help information
  -V, --version                                                Display semver version

Commands:
  cnm  | clear-node-modules [opts]                             Removes every node_modules folder, the lock file, .dist (the builds and the coverage report), a dist folder that a failed build left in a workspace, and the caches, clears the yarn cache, and installs again.
  c    | config [opts]                                         Open repo.config.ts, the config of the repo and devkit's settings (its devkit part), in the editor it names (programs.editor).
  clw  | create-libs-workspace [opts] <workspace>              Create a new library in the libs folder.
       | wow [opts]                                            Wow!

Insight Commands
  cloc | count-lines-of-code [opts]                            Count lines of code in the repo.
  lis  | list-import-statements [opts]                         Print an import statement for each value export of every lib, by its package name.
  lid  | list-imported-dependencies [opts]                     List all imported internal and external dependencies for each workspace.
  lif  | list-imported-files [opts] [n]                        List the most imported files across the repo.
  lind | list-imported-node-dependencies [opts]                List all imported built-in node dependencies for each workspace.
  lirf | list-imports-recursively-for [opts] [entryPoints...]  List imports recursively for specified entry points.
  llme | list-lib-module-exports [opts]                        List all available modules and their exports from the libs directory.
  r    | repo [opts]                                           Print what repo.config.ts declares and what follows from it, as the tasks have it: every tag with its files, the files no tag takes, the programs devkit starts and how, the workspaces with their kind, and the files of each tool.

Task Commands
  dc   | dash-chars [opts] [globs...]                          Fail on an em dash in the files of the repo; with --fix, replace each with a hyphen.
  ef   | empty-files [opts] [globs...]                         Fail on the empty files of the workspaces; with --fix, delete them.
  e    | eslint [opts] [globs...]                              Lint with ESLint, errors only (eslint --quiet), the changed files and what imports them; with --fix, fix what it can (eslint --fix).
  it   | index-ts [opts] [globs...]                            Fail when the index.ts, its test or the package.json exports of a lib are not as its src/ and src/types/ make them; with --fix, write them.
  i    | install [opts] [globs...]                             Install the packages from yarn.lock as it is (yarn install --immutable); with --fix, update yarn.lock (yarn install).
  k    | knip [opts] [globs...]                                Find unused files, exports and dependencies with knip, in the whole repo.
  mcf  | missing-coverage-files [opts] [globs...]              Check that the last coverage run covered every file in full.
  md   | missing-dependencies [opts] [globs...]                Fail on a package that the code of a lib or app imports and its package.json does not list; with --fix, add it (yarn add).
  mtf  | missing-tsdoc-files [opts] [globs...]                 Check that every export of the libs has TSDoc and a file of its own.
  pc   | platform-check [opts] [globs...]                      Check that the libs declared platform-neutral reach nothing of node, and warn for each lib that declares no platform.
       | precommit [opts] [globs...]                           The gate before a commit: install, the fixers, typecheck and tests.
       | prepush [opts] [globs...]                             The gate before a push: install, empty-files, dash-chars, index-ts, workspace-imports, missing-dependencies, eslint, prettier, typecheck, missing-tsdoc-files, knip, platform-check, test-coverage, readme, missing-coverage-files.
       | prettier [opts] [globs...]                            Check that the changed files are formatted with Prettier; with --fix, format them.
       | readme [opts] [globs...]                              Fail on a README that is not as it is written from its template and the exports of the libs; with --fix, write it.
       | run [opts] [names...]                                 Run tasks, eg. precommit, prepush, ... or single tasks.
       | test [opts] [globs...]                                Run the tests with vitest that a change affects: the changed tests and those that import a changed file.
  tc   | test-coverage [opts] [globs...]                       Run all the tests with vitest with coverage, and write the report to .dist/coverage.
  t    | typecheck [opts] [globs...]                           Typecheck each project of repo.config.ts with tsc (tsc -p <project> --noEmit): the whole program of the root tsconfig.json and the JavaScript configs.
  wi   | workspace-imports [opts] [globs...]                   Fail on an import of a workspace by its own package name; with --fix, replace each with a relative import.

Build Commands
  ba   | build-app [opts] <workspaces...>                      Build each selected app into one bundle in its dist folder, as the "devkit": { "build": ... } field of its package.json says, move each build that passes its checks to .dist/apps, up to --concurrency at a time, and end with a summary.
  bl   | build-lib [opts] <workspaces...>                      Build the selected libs, each in its dist folder, move each build that passes its checks to .dist/libs, up to --concurrency at a time, and end with a summary.
  chs  | changeset [opts]                                      From a change to a new version on npm, one step per command.
  p    | publish [opts] <workspaces...>                        Publish the build of each selected workspace in .dist to npm, each after the selected ones it depends on, and end with a summary. A version that npm has is left alone.

Workspace Commands
       | ws [opts]                                             Run a command of the package manager in one workspace: `ws <workspace> <command> [...args]`.
       | wsp [opts]                                            Run a command of the package manager in the selected workspaces, up to 10 at a time, in topological order.
       | wss [opts]                                            Run a command of the package manager in the selected workspaces, one at a time, in topological order.
```

## License

Released under the [MIT License](./LICENSE).
