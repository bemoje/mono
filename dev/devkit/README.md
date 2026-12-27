# devkit

Development utilities for the monorepo: builds, publishing, changesets, the tools of the repo, fixes and insights, in one command line.

**Warning**: It is made for the monorepo it lives in. Do not expect it to work elsewhere. Use at own risk.

## Usage

In the repo, devkit runs from its source with `yarn dk <command>` from the repo root, and with `yarn run -T dk <command>` from any other folder of the repo (`-T` takes the script from the root package.json). Either way it works from the repo root. No workspace has scripts of its own. `yarn dk --help` lists every command, and `yarn dk <command> --help` says the rest.

- `build [workspaces...]` builds the selected libs and apps, and `publish <workspaces...>` publishes them to npm. `--all`, `--all-libs` and `--all-apps` select every lib and app, every lib, every app; they add to the workspaces named. A workspace of `dev/` runs from its source: neither command takes one. A build is made and checked in the workspace's dist folder; one that passed is moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>` in the repo root, and `publish` publishes it from there, and waits until npm serves each version before a workspace that depends on it starts. A version that npm accepted and does not serve within 15 minutes is listed as `published, not served by npm yet`, not as failed: the run exits with 1, and publishing again later is safe, the version is then already on npm. A workspace is named by its directory name, its path from the repo root, its package name or a glob over any of them, also comma-separated: `yarn dk build string,array`, `yarn dk build 'apps/*' --all-libs`. They run in one process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary. How an app is built is in its package.json:

  ```json
  "devkit": { "build": { "bundleDependencies": true, "external": ["typescript"], "optionalImport": ["tsup"], "copy": ["schema.json"], "binAliases": ["sn"] } }
  ```

  The bin of an app is named as its folder. `binAliases` adds names that start the same file.

- Every command has a short alias, shown by `yarn dk --help`. `run <commands...>` runs several in one process, in order, and stops at the first that fails: `yarn dk run eslint prettier 'vitest precommit'`. A command of more words is one quoted word, split as a shell does, so `'vitest run "a b.test.ts"'` keeps its space; a command that is unknown fails before any runs. Each step gives an `[OK]` line with its seconds when done, and the run a `[PASS]` line; on a terminal a step shows `[STARTED]` while it runs, and its `[OK]` line takes its place when the step printed nothing. Devkit prints no color when stdout is not a terminal or `NO_COLOR` is set, and always with `FORCE_COLOR`. `vitest run <files...>` runs selected test files. `vitest precommit`, `vitest prepush` and `vitest prepublish` print nothing when the tests pass, and everything vitest wrote when they fail (in color when devkit prints color); `vitest run` prints live. With `--debug` they print what vitest writes as it goes, also when it is part of the line of a step of `run` (`yarn dk run 'vitest precommit --debug'`); `run --debug` gives every step `--debug`, which a gate takes as `yarn precommit --debug`. Each of the three also checks, from vitest's own report, that every test file it was to run did run, and fails naming the files that did not.
- `for ws`, `for wsp` and `for wss` run a yarn command in one or in the selected workspaces. Every word after the workspace goes to yarn as it is.
- Each check is a command: `clear-caches`, `missing-dependencies`, `constraints`, `readme`, `eslint`, `prettier`, `typecheck`, `knip`, `dead-files`, `platform-check`, `todo-tests` and `vitest precommit`, `vitest prepush` and `vitest prepublish`. They take no options and always fix what they can. A tool that fails ends the process with its own exit code. `eslint` lints only the files whose result can have changed since they last came out clean ([README, Gates](/README.md#gates)). The gates are the scripts `scripts/precommit.sh`, `scripts/prepush.sh` and `scripts/prepublish.sh`, each a `yarn dk run` of these commands: the order of the lines is the order of the checks. `-q` after the gate's name (`yarn precommit -q`) holds the stdout of the gate and prints it only when the gate fails, and `--no-color` makes it print no color.
- `changeset` is one command for each step from a change to a version on npm: `status` says for each published workspace whether what changed since its release needs a changeset, `add` and `rebundle` write them, `version` applies them. A new workspace is unreleased as a whole until a release raises its version. `rebundle` is for an app that needs one only for a lib it carries; an app with changes of its own gets one written for those, and that release rebuilds its bundle too. `seen <workspaces...> --why "<one line>"` is for a change that alters nothing that is built or published: it marks the changed files, each with the hash of its content, in `.changeset/seen.json`, and the verdict becomes `ok: seen`. A file that changes again, or a release, ends the mark. A marked file of a lib does not count for the apps that carry the lib either.
- `clear-node-modules` lists what it removes and asks before it does, unless `--yes`.
- `import-libs <filepath>` (`imp`) inserts the imports of the libs that a file uses and does not have, which the editor does not offer: the statements of `report import-statements`, less those of the workspace the file is in. A name counts as used when it stands in the file as an identifier of its own, read from its syntax: not after a dot, not a property key, not in a string or a comment, and not one the file imports or declares. The statements go in order after the last import, or at the top; each is printed. A relative path is from the folder devkit was started in.
- `start-work-app` starts the site of the work app, and `vitest open-coverage` opens the coverage report.

## Code

[`src/cli.ts`](src/cli.ts) declares the commands. Each `.setAction()` loads its handler lazily from `src/commands/`.

- **`src/commands/`** holds the handlers and nothing else: one file a command that has an action, with one export, its handler. The file is named as the command by its full name, not its alias, a subcommand with its path in front joined by `_`; the handler is that name in camelCase with `Action`: `dead-files.ts` exports `deadFilesAction`, `report_unused-exports.ts` exports `reportUnusedExportsAction`.
- **A handler** holds what is about the arguments, the options and the context: it reads them, branches on them and prints. What it calls takes plain values, never the context. A handler that needs nothing of the context takes no parameter.
- **Everything else** goes, by the first that fits, so that a tool is its handler and one folder:
  1. What devkit and the configs of the root know of the repo in general (its workspaces, `repo.config.ts` and its tags, its files, the import graph, the package manager, the exports of its libs, how a run ended), free of the command line (no logger, context, command, `CheckFailedError`, exit code or `@bemoje/cli`): [`src/repo/`](src/repo). It imports nothing else of devkit, which ESLint checks.
  2. A step or the data of one tool, with or without the command line: that tool's folder in `src/lib/`. Another tool and any report may import it.
  3. Used by several tools and not about the repo, or needs the command line: directly in `src/lib/`.
  4. A small helper of one handler: unexported in that handler's file, below the handler.
- **`src/lib/`** has a folder a tool: `build`, `lint` (`eslint`), `test` (`vitest`, `todo-tests`), `changeset`, `publish`, `report`, `platform` (`platform-check`), `dependencies` (`constraints`, `outdated`, `missing-dependencies`, `clear-node-modules`), `scaffold` (`create-libs-workspace`, `import-libs`), `backup` (`backup`), `readme`, `cleanup`, `tools` (`knip`, `prettier`, `typecheck`) and `work-app` (`start-work-app`). A file has one export, named as the file, and no two files share a name; a type is in the folder of its tool. The one file that exports nothing is `lint/eslintWorker.ts`, the entry of a worker thread, as `graph/cruiseWorker.ts` is in `src/repo/`.
- **`src/repo/`** has a folder a topic: `workspaces`, `config`, `files`, `graph`, `packages`, `exports` and `run`. A type is beside the code it is of.
- **Tests** are in `src/tests/`, each named as the file it tests: `dead-files.test.ts`.

## License

Released under the MIT License.
