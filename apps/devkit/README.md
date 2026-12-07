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
- Each task (`apps/devkit/src/tasks`) is a command of `tasks`: `dk tasks <task> [globs...]` is `dk run <task> [globs...]`, and `dk run` runs several at once. A task that starts a tool (tsc, knip, prettier, eslint, vitest) gives it the first option that is none of devkit's, and every word after it: `dk tasks test libs/array -t 'a name'`. Such a run always runs, and leaves the record of what passed as it was.

## Help

```
Usage: devkit [cmd] [opts]

Development utilities for the monorepo.

Options:
  -D, --debug                                     Display debug information

Command Options:
  -h, --help                                      Display help information
  -V, --version                                   Display semver version

Commands:
  ba  | build-app [opts] <workspaces...>          Build each selected app into one bundle in its dist folder.
  bl  | build-lib [opts] <workspaces...>          Build each selected lib in its dist folder.
  chs | changeset [opts]                          From a change to a new version on npm, one step per command.
  cnm | clear-node-modules [opts]                 Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.
  c   | config [opts]                             Open repo.config.ts in the editor.
  clw | create-libs-workspace [opts] <workspace>  Create a new library in the libs folder.
  fw  | forWorkspace [opts]                       Run a command of the package manager in one workspace.
  fwp | forWorkspacesParallel [opts]              Run a command of the package manager in the selected workspaces, in parallel.
  fws | forWorkspacesSequential [opts]            Run a command of the package manager in the selected workspaces, one at a time.
  p   | publish [opts] <workspaces...>            Publish each selected workspace to npm, each after those it depends on.

Report Commands
  cl  | count-lines [opts]                        Count lines of code in the repo.
  ld  | list-deps [opts]                          List all imported internal and external dependencies for each workspace.
  ldf | list-deps-for [opts] [paths...]           List imports recursively for specified entry points.
  lis | list-import-statements [opts]             Print an import statement for each value export of every lib, by its package name.
  lif | list-imported-files [opts] [n]            List the most imported files across the repo.
  lle | list-lib-exports [opts]                   List all available modules and their exports from the libs directory.
  lnd | list-node-deps [opts]                     List all imported built-in node dependencies for each workspace.
  rd  | repo-details [opts]                       Print what repo.config.ts declares and what follows from it.

Task Commands
      | run [opts] [names...]                     Run tasks, eg. precommit, prepush, ... or single tasks.
  t   | tasks [opts]                              Dev tasks
```

## License

Released under the [MIT License](./LICENSE).
