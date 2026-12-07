# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>`, from any folder of the repo: it works from the repo root. No workspace has scripts of its own.

- `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes them to npm. A build is made and checked in the workspace's dist folder; one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root, and `publish` publishes it from there. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build-lib string,array`, `yarn dk build-app 'apps/*'`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"] } }
  ```

- `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces. Every word after the workspace goes to yarn as it is.
- Each task (`apps/devkit/src/tasks`) is a command of `tasks`: `dk tasks <task> [globs...]` is `dk run <task> [globs...]`, and `dk run` runs several at once. A task that starts a tool (tsc, knip, prettier, eslint, vitest) gives it the first option that is none of devkit's, and every word after it: `dk tasks test libs/array -t 'a name'`. Such a run always runs, and leaves the record of what passed as it was.

## Help

```
Usage: devkit [cmd] [opts]

Development utilities for the monorepo.

Options:
  -D, --debug                                                     Display debug information

Command Options:
  -h, --help                                                      Display help information
  -i, --interactive                                               Choose a command and what it takes in a prompt, and run it.
  -V, --version                                                   Display semver version

Commands:
      | build-app [opts] <workspaces...>                          Build each selected app into one bundle in its dist folder.
      | build-lib [opts] <workspaces...>                          Build each selected lib in its dist folder.
  chs | changeset [opts]                                          From a change to a new version on npm, one step per command.
  cnm | clear-node-modules [opts]                                 Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.
  cfg | config [opts]                                             Open repo.config.ts in the editor.
  clw | create-libs-workspace [opts] <workspace>                  Create a new library in the libs folder.
  ws  | forWorkspace [opts] <workspace> [command...]              Run a command of the package manager in one workspace.
  wsp | forWorkspacesParallel [opts] <workspaces> [command...]    Run a command of the package manager in the selected workspaces, in parallel.
  wss | forWorkspacesSequential [opts] <workspaces> [command...]  Run a command of the package manager in the selected workspaces, one at a time.
      | publish [opts] <workspaces...>                            Publish each selected workspace to npm, each after those it depends on.
      | reports [opts]                                            Print a report on the repo: its config, files, imports, exports or lines of code.

Task Commands
      | run [opts] [names...]                                     Run tasks, eg. precommit, prepush, ... or single tasks.
  t   | tasks [opts]                                              Dev tasks
```

## License

Released under the [MIT License](./LICENSE).
