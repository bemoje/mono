# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>`, from any folder of the repo: it works from the repo root. No workspace has scripts of its own.

- `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes them to npm. A build is made and checked in the workspace's dist folder; one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root, and `publish` publishes it from there. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build-lib string,array`, `yarn dk build-app 'apps/*'`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"] } }
  ```

- `for ws`, `for wsp` and `for wss` run a yarn command in one or in the selected workspaces. Every word after the workspace goes to yarn as it is.
- Each task (`apps/devkit/src/tasks`) is a command of `tasks`: `dk tasks <task> [globs...]` is `dk run <task> [globs...]`, and `dk run` runs several at once. A task that starts a tool (tsc, knip, prettier, eslint, vitest) gives it the first option that is none of devkit's, and every word after it: `dk tasks test libs/array -t 'a name'`. Such a run always runs, and leaves the record of what passed as it was.

## Help

```
Usage: devkit [cmd] [opts]

Development utilities for the monorepo.

Options:
  -D, --debug                                                        Display debug information
  -h, --help                                                         Display help information
  -i, --interactive                                                  Choose a command and what it takes in a prompt, and run it.
  -V, --version                                                      Display semver version

Commands:
  cfg     | config [opts]                                            Open repo.config.ts in the editor.

Action Commands
  ba      | build-app [opts] <workspaces...>                         Build each selected app into one bundle in its dist folder.
  bl      | build-lib [opts] <workspaces...>                         Build each selected lib in its dist folder.
  cnm     | clear-node-modules [opts]                                Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.
  clw     | create-libs-workspace [opts] <workspace>                 Create a new library in the libs folder.
  pub     | publish [opts] <workspaces...>                           Publish each selected workspace to npm, each after those it depends on.

Changeset Commands
  ch      | changeset [opts]                                         From a change to a new version on npm, one step per command.
  ch a    |   add [opts]                                             3. Write a changeset.
  ch p    |   plan [opts]                                            4. The versions that the changesets add up to.
  ch rb   |   rebundle [opts]                                        2. Write the changeset for the apps that only carry a changed lib.
  ch s    |   status [opts]                                          1. What is unreleased, what has a changeset, what would go wrong.
  ch v    |   version [opts]                                         5. Apply them: bump versions, write CHANGELOG.md, delete the changesets.

Report Commands
  rp      | report [opts]                                            Print a report on the repo: its config, files, imports, exports or lines of code.
  rp cl   |   count-lines [opts]                                     Count lines of code in the repo.
  rp d    |   deps [opts]                                            List all imported internal and external dependencies for each workspace.
  rp df   |   deps-for [opts] [paths...]                             List imports recursively for specified entry points.
  rp f    |   files [opts] <query...>                                Print the files of the repo that a query of tags selects.
  rp is   |   import-statements [opts]                               Print an import statement for each value export of every lib, by its package name.
  rp if   |   imported-files [opts] [n]                              List the most imported files across the repo.
  rp le   |   lib-exports [opts]                                     List all available modules and their exports from the libs directory.
  rp nd   |   node-deps [opts]                                       List all imported built-in node dependencies for each workspace.
  rp repo |   repo-details [opts]                                    Print what repo.config.ts declares and what follows from it.
  rp t    |   tags [opts] <files...>                                 Print the tags of each file, a path from the repo root.

Task Commands
  r       | run [opts] [names...]                                    Run tasks, eg. precommit, prepush, ... or single tasks.
  t       | tasks [opts]                                             Dev tasks
  t dc    |   dash-chars [opts] [globs...]                           Fail on an em dash in the files of the repo.
  t ef    |   empty-files [opts] [globs...]                          Fail on the empty files of the workspaces.
  t l     |   eslint [opts] [globs...]                               Lint with ESLint, errors only.
  t its   |   index-ts [opts] [globs...]                             Fail when the index.ts or the exports of a lib are out of date.
  t i     |   install [opts] [globs...]                              Install the packages from yarn.lock as it is.
  t k     |   knip [opts] [globs...]                                 Find unused files, exports and dependencies with knip.
  t mcf   |   missing-coverage-files [opts] [globs...]               Check that the last coverage run covered every file in full.
  t md    |   missing-dependencies [opts] [globs...]                 Fail on an imported package that package.json does not list.
  t mtf   |   missing-tsdoc-files [opts] [globs...]                  Check that every export of the libs has TSDoc and a file of its own.
  t pfc   |   platform-check [opts] [globs...]                       Check that the platform-neutral libs reach nothing of node.
  t prec  |   precommit [opts] [globs...]                            The gate before a commit: install, the fixers, typecheck and tests.
  t prep  |   prepush [opts] [globs...]                              The gate before a push.
  t prt   |   prettier [opts] [globs...]                             Check that the changed files are formatted with Prettier.
  t r     |   readme [opts] [globs...]                               Fail on a README that is out of date.
  t t     |   test [opts] [globs...]                                 Run the tests that a change affects, with vitest.
  t cov   |   test-coverage [opts] [globs...]                        Run all the tests with coverage, with vitest.
  t tc    |   typecheck [opts] [globs...]                            Typecheck each project of repo.config.ts with tsc.
  t wsi   |   workspace-imports [opts] [globs...]                    Fail on an import of a workspace by its own package name.

Workspace Commands
  f       | for [opts]                                               Workspace actions
  f ws    |   workspace [opts] <workspace> [command...]              Run a command of the package manager in one workspace.
  f wsp   |   workspacesParallel [opts] <workspaces> [command...]    Run a command of the package manager in the selected workspaces, in parallel.
  f wss   |   workspacesSequential [opts] <workspaces> [command...]  Run a command of the package manager in the selected workspaces, one at a time.
```

## License

Released under the [MIT License](./LICENSE).
