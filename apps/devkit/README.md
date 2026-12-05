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
- The tools of the repo (tsc, knip, prettier, eslint, vitest) are not commands of devkit: the tasks of `dk run` start each itself, with every argument in the task, and by hand the scripts of the root package.json run them (`yarn typecheck`, `yarn knip-check`, `yarn prettier-check`, `yarn eslint-check`, `yarn test`, `yarn test-coverage`).

## Help

```
Usage: devkit [cmd] [opts]

Development utilities for the monorepo.

Options:
  -D, --debug                                                  Display debug information

Command Options
  -h, --help                                                   Display help information
  -V, --version                                                Display semver version

Commands:
  cnm  | clear-node-modules [opts]                             Removes every node_modules folder, the lock file, .dist (the builds and the coverage report), a dist folder that a failed build left in a workspace, and the caches, clears the yarn cache, and installs again.
  c    | config [opts]                                         Edit the config
  clw  | create-libs-workspace [opts] <workspace>              Create a new library in the libs folder.
       | wow [opts]                                            Wow!

Build Commands
  ba   | build-app [opts] <workspaces...>                      Build each selected app into one bundle in its dist folder, as the "devkit": { "build": ... } field of its package.json says, move each build that passes its checks to .dist/apps, up to --concurrency at a time, and end with a summary.
  bl   | build-lib [opts] <workspaces...>                      Build the selected libs, each in its dist folder, move each build that passes its checks to .dist/libs, up to --concurrency at a time, and end with a summary.
  br   | build-readme [opts]                                   Generate the root README.md from template.
  chs  | changeset [opts]                                      From a change to a new version on npm, one step per command.
  p    | publish [opts] <workspaces...>                        Publish the build of each selected workspace in .dist to npm, each after the selected ones it depends on, and end with a summary. A version that npm has is left alone.

Check Commands
  mcf  | missing-coverage-files [opts]                         Show files with missing test coverage.
  mtf  | missing-tsdoc-files [opts]                            Validate TSDoc documentation for all library exports.
  pc   | platform-check [opts]                                 Check that the libs declared platform-neutral reach nothing of node, and warn for each lib that declares no platform.

Fix Commands
  fa   | fix-all [opts]                                        Run all fix commands, for every workspace.
  fdc  | fix-dash-chars [opts]                                 Replace bad dash characters (em-dash) with regular dashes.
  fef  | fix-empty-files [opts]                                Remove empty files from all workspaces.
  fit  | fix-index-ts [opts] [dirnames...]                     Generate barrel export index.ts for a workspace, and the exports of its package.json.
  fmd  | fix-missing-dependencies [opts] [wsPaths...]          Check for missing dependencies in workspaces and suggest commands to add them.
  fvi  | fix-vitest-imports [opts] [glob]                      Ensure all test files have necessary Vitest imports.
  fwi  | fix-workspace-imports [opts]                          Fix incorrect workspace imports.

Insight Commands
  cloc | count-lines-of-code [opts]                            Count lines of code in the repo.
  lis  | list-import-statements [opts]                         List all import statements found in libs source files.
  lid  | list-imported-dependencies [opts]                     List all imported internal and external dependencies for each workspace.
  lif  | list-imported-files [opts] [n]                        List the most imported files across the repo.
  lind | list-imported-node-dependencies [opts]                List all imported built-in node dependencies for each workspace.
  lirf | list-imports-recursively-for [opts] [entryPoints...]  List imports recursively for specified entry points.
  llme | list-lib-module-exports [opts]                        List all available modules and their exports from the libs directory.
  ltis | list-top-import-statements [opts] [n]                 List the most used import statements across the repo.

Workspace Commands
       | ws [opts]                                             Run a yarn command in one workspace: `ws <workspace> <command> [...args]`.
       | wsp [opts]                                            Run a yarn command in the selected workspaces, up to 10 at a time, in topological order.
       | wss [opts]                                            Run a yarn command in the selected workspaces, one at a time, in topological order.
```

## License

Released under the [MIT License](./LICENSE).
