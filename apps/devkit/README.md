# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>`, from any folder of the repo: it works from the repo root. No workspace has scripts of its own.

- `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes their dist folders to npm. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build-lib string,array`, `yarn dk build-app 'apps/*'`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"] } }
  ```

- `knip`, `check-prettier`, `fix-prettier`, `check-eslint`, `fix-eslint`, `vitest`, `typecheck` and `ts` run the tools of the repo with its settings. Every word after the command goes to the tool as it is, after the defaults, and a default is left out when the words give that option themselves: `yarn dk check-eslint --cache-location .cache/x a.ts`. `yarn dk <tool> --help` shows the tool's own help.
- `test-coverage` runs the tests with coverage, and `test-coverage-watch` does so in a watch session, where a change runs only the tests it affects and the report stays whole. Every word after the command goes to vitest as it is, options and files alike: `yarn dk test-coverage --reporter=verbose libs/regex`. What a passing test writes to the console is left out.
- `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces.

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
  cnm  | clear-node-modules [opts]                             Removes every node_modules and dist folder, the lock file, the coverage report and the caches, clears the yarn cache, and installs again.
  c    | config [opts]                                         Edit the config
  clw  | create-libs-workspace [opts] <workspace>              Create a new library in the libs folder.
       | wow [opts]                                            Wow!

Build Commands
  ba   | build-app [opts] <workspaces...>                      Build each selected app into one bundle in its dist folder, as the "devkit": { "build": ... } field of its package.json says, up to --concurrency at a time, and end with a summary.
  bl   | build-lib [opts] <workspaces...>                      Build the selected libs into their dist folders, up to --concurrency at a time, and end with a summary.
  br   | build-readme [opts]                                   Generate the root README.md from template.
  chs  | changeset [opts]                                      From a change to a new version on npm, one step per command.
  p    | publish [opts] <workspaces...>                        Publish the dist folder of each selected workspace to npm, each after the selected ones it depends on, and end with a summary. A version that npm has is left alone.

Check Commands
  mcf  | missing-coverage-files [opts]                         Show files with missing test coverage.
  mtf  | missing-tsdoc-files [opts]                            Validate TSDoc documentation for all library exports.
  tc   | test-coverage [opts]                                  Run the tests with coverage: `test-coverage [vitest options and files...]`.
  tcw  | test-coverage-watch [opts]                            Run the tests with coverage in a watch session: `test-coverage-watch [vitest options and files...]`.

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

Tool Commands
  ce   | check-eslint [opts]                                   Run eslint with: --cache --cache-location .cache/eslint/.eslintcache --cache-strategy content
  cp   | check-prettier [opts]                                 Run prettier with: --cache --cache-location .cache/prettier/.prettier-cache --cache-strategy content --check --ignore-unknown
  fe   | fix-eslint [opts]                                     Run eslint with: --cache --cache-location .cache/eslint/.eslintcache --cache-strategy content --fix
  fp   | fix-prettier [opts]                                   Run prettier with: --cache --cache-location .cache/prettier/.prettier-cache --cache-strategy content --write --ignore-unknown --list-different
  k    | knip [opts]                                           Run knip with: --config knip.jsonc --cache --cache-location .cache/knip
       | ts [opts]                                             Run node with: --env-file-if-exists=.env --import tsx --import ./scripts/enablePrettyStackTrace.ts
  t    | typecheck [opts]                                      Run tsc with: -p tsconfig.json --noEmit
  v    | vitest [opts]                                         Run vitest with: --cache
```

## License

Released under the [MIT License](./LICENSE).
