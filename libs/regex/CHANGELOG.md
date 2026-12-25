# @bemoje/regex

## 4.1.3

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 4.1.2

### Patch Changes

- c74c721: Internal files export by name and not as a default export. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.

## 4.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.1.0

### Minor Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

## 4.0.0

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

- 6fbd64a: New function `rexecIterator`: an iterator over all matches of a regular expression in a string, each with its capturing groups.

### Patch Changes

- 4efdf62: Three libs import less of node, and two of them now nothing: `@bemoje/fn` and `@bemoje/regex` also load in a browser.

  - `@bemoje/fn`: `functionSpy` no longer imports node's `util/types` to see whether a function is async. It now gives back the generator of an async generator function: it handed back a promise of it, which cannot be iterated.
  - `@bemoje/regex`: the matches of `rexecIterator` are shown by `console.log` as before, without importing node's `util`.
  - `@bemoje/tscode`: `parseImportStatement` no longer depends on `upath`. A module path that starts with a drive letter (`C:/dir/module`) is `absolute` on every platform; outside Windows it was a `package`.

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- 5ce93af: The README and the package description no longer present `regexEscapeString`, which the package stopped exporting in an earlier version. For escaping, use `escapeRegExp` from es-toolkit.
- 8fe9dd7: `rexec` finds the line and column of each match without reading the whole string again for every match: the string is read once for its line breaks, and each match is then looked up from the line of the one before it. On a long string with many matches that is thousands of times faster, with the same results.

  `rexec` also no longer runs forever, until memory is used up, in two cases. A regex without the `g` flag now gives every match, as one with the flag does. And a match that is empty (`/x*/g` on `'ab'`) is stepped past, and reported once at each position.

## 3.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 3.0.1

### Patch Changes

- fix build pipeline

## 3.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
