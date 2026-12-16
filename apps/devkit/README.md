# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>`, from any folder of the repo: it works from the repo root. No workspace has scripts of its own. `yarn dk --help` lists every command, and `yarn dk <command> --help` says the rest.

- `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes them to npm. A build is made and checked in the workspace's dist folder; one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root, and `publish` publishes it from there. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build-lib string,array`, `yarn dk build-app 'apps/*'`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"] } }
  ```

- `for ws`, `for wsp` and `for wss` run a yarn command in one or in the selected workspaces. Every word after the workspace goes to yarn as it is.
- Each task is a command of `tasks`: `dk tasks <task> [globs...]` is `dk run <task> [globs...]`, and `dk run` runs several at once: the gates are the scripts `precommit`, `prepush`, `prepublish` and `ci` of the root package.json, each a `dk run` with its list of tasks. A task that starts a tool (tsc, knip, prettier, eslint, vitest) gives it the first option that is none of devkit's, and every word after it: `dk tasks test libs/array -t 'a name'`. Such a run always runs, and leaves the record of what passed as it was. `eslint`, `prettier`, `knip` and `typecheck` work on the whole repo every time, and the cache of each tool decides what there is to do; a glob narrows `eslint` and `prettier`, and `--force` deletes the caches first.

## License

Released under the MIT License.
