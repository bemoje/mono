# @bemoje/cli

## 6.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

### Minor Changes

- 6fbd64a: New helpers `getCommandAndSiblings` and `getCommandSiblings`: the subcommands of a command's parent, with and without the command itself.

  A subcommand whose initials are taken by a sibling now gets no generated alias. It used to get one of the first two letters of each word (`bundle` got `bu` beside `build`). To give it an alias, use `.setAliases()` or `.addAliases()`.

  The error of `addAliases` for an alias that a sibling command has now names the command and the sibling, and lists the aliases of every sibling.

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- 0219a3a: Imports only the functions it uses from the libs that are bundled into it. Nothing changes in how it is used.
- e37121c: A subcommand with a name of one word and at most three characters (`ts`, `ws`, `add`) no longer gets a generated alias. The alias saved a letter or two, and took that letter from a longer command: `ts` took `t`, so `typecheck` got `ty`. To keep an alias on such a command, give it one with `.setAliases()`.

  `addArgument` now throws on a command that has subcommands, as `command` and `addCommand` already did on a command that has arguments: a word after the command's name could otherwise be a subcommand or an argument. Adding a subcommand to a command with arguments is now also an error in the types. Options and an action on a command with subcommands work as before.

  The help lists the aliases of the subcommands in a column of their own, so the names line up also for a subcommand without an alias. When no subcommand has an alias there is no such column.

- 6fbd64a: Imports single functions and types from the packages it depends on (`es-toolkit/predicate/isFunction`, `@bemoje/types/Any`) instead of the whole package. Nothing changes in how it is used.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [4efdf62]
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [0845d4f]
- Updated dependencies [84bfbf6]
- Updated dependencies [e86fa8e]
- Updated dependencies [17282fc]
  - @bemoje/fn@3.0.0
  - @bemoje/decorators@3.0.0
  - @bemoje/node@3.0.0
  - @bemoje/object@4.0.0

## 5.1.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

  - `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
  - `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

  No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 5.0.3

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 5.0.2

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

## 5.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Rebuilt with the current versions of the libraries that are bundled into it. Its own code changed in style at most: no change in its own behaviour or API.

## 5.0.0

### Major Changes

- An option written with `<value>` is required at run time, as its type (`string`, never undefined) always said: when it is not given and has no default value and no environment value, `parseArgv()` reports `Missing option -o, --output <dir>` in `errors`. In 4.0.1 it was left out of `opts` with no error. Give such an option a default, or write it `[value]`, if it may be left out. The same holds for `<values...>`.
- An option that takes a value, given without one (at the end of argv, or followed by another option or by `--`), is a validation error naming it (`Option --output requires a value`). In 4.0.1 it became `true`, or it took the next option as its value (`--output -f` gave `output: '-f'`, and `-f` was lost). A value that starts with `-` is still taken when it is a negative number or a lone `-`, and any value can be given as `--output=-f`. An optional variadic option (`[values...]`) may still be given without values and is then `[]`.
- `--no-<name>` of an option that takes a value is a validation error; in 4.0.1 it set the option to `false`, which its type does not allow. A boolean flag given a value with `=` (`--force=yes`) is a validation error; in 4.0.1 it became the string `'yes'`.
- Positional words that no argument takes are validation errors (``Unexpected argument `b` ``), and on a command with subcommands an unknown name is ``Unknown command `bild` ``. In 4.0.1 they were dropped without a word, so a mistyped subcommand ran the parent.
- `setAction` returns the command typed with what the action returns (a fourth type parameter, `R`), no longer `this`: a subclass that chained its own methods after `setAction` loses their type there. `execute()` of the parse result is typed with the action's result, where it was `Promise<void>`.
- A required option declared with `env` (`-t, --token <value>` with `{ env: 'TOKEN' }`) is typed `string`. In 4.0.1 such a call fell through to the boolean overload and typed a key like `"token<value>"?: boolean`.
- An optional variadic option (`-e, --exclude [patterns...]`) is typed `string[]`, as it is at run time. In 4.0.1 it was typed `string | undefined`.
- Constructing a command no longer replaces `console.debug` for the whole process. The published 4.0.1 did not do that either: the override came in after it and was never released; it is noted here because the unreleased code had it.

### Minor Changes

- An action may return a value, and `execute()` of the parse result gives it back with its type inferred from the action (`ActionHandler` and `ParseArgvResult` have a type parameter for it; a command with subcommands gives `unknown`). When a hook such as `--help` or a validation error stops before the action, `execute()` gives `undefined`. Before, an action had to return `void` and `execute()` gave nothing.
- An option of the user's may take the long name of a built-in (`--help`, `--debug`, `--version`): it replaces the built-in and its hook, and its type replaces the built-in's (`-l, --debug <level>` makes `opts.debug` a `string`). An option of the user's may also take a built-in's short flag (`-h, --host <addr>`): the built-in then keeps only its long name (`--help`). Both threw in 4.0.1. `setVersion` adds `--version` without `-V` when `-V` is taken.
- A subcommand may come after options of its parent (`git -v clone url`); in 4.0.1 it had to be the first word.
- The debug hook (`-D`) prints through the logger of the run (`[DEBUG]` lines), with the command at depth 3.

### Patch Changes

- The published package lists every package its built files import: `humanize-duration` and `memoizee`, which come in with bundled workspace libraries, were missing from the dependencies of 4.0.1, so a fresh install did not load.
- `--kebab-name=value` works like `--kebab-name value`; it was reported as an unknown option. `-s=value` gives `value`, not `=value`.
- A variadic option given more than once keeps the values of every time (`-i a -i b` gives `['a', 'b']`, not `['b']`).
- A positional word after a variadic option's values is no longer taken from the wrong place when an earlier positional has the same text (`a b -i x a` gave the arguments `b, a`).
- Words after `--` are left as they are; an option-like one such as `--output-dir` was renamed to `--outputDir`.
- An unknown short flag is reported as given (`Unknown option -z`, not `--z`).
- `addOptionHook` for an option the command does not have throws an error naming it, not a `TypeError`.

## 4.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
