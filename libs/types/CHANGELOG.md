# @bemoje/types

## 5.0.2

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 5.0.1

### Patch Changes

- d8078d8: `StringKeyOf` and `ObjectEntry` are spelled `keyof T & string`; the type is the same for a caller.

## 5.0.0

### Major Changes

- 61ea7d5: The type `Any` is removed: write `any` instead.

  New type `OmitValues<T, V>`: `T` without the given values, where a key whose type may hold one of them is optional.

## 4.0.1

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.

## 4.0.0

### Major Changes

- 7992897: Every type is declared in a file of its own, named as the type, in `src/types/`. The index exports each one by name.

  - **Removed:** the subpath `@bemoje/types/Locale`. Each of its eight types has a subpath of its own (`@bemoje/types/LocalesMonths`, `@bemoje/types/LocaleWeekDayNames` and so on), and so has every type that was declared beside another one: `StrictlyDeepArray`, `StrictlyDeepObject`, `IsDeepEqual`, `IsStrictEqual`, `StrictEquals`, `MapKeys`, `PredicateFnUnstrict`, and the validator types (`SyncValidator`, `AsyncValidator`, `ValidatorResult` and the other six). Importing from `@bemoje/types` is as before.

## 3.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

- 6697319: `PackageJson` is the type of type-fest now: every field that npm, node, TypeScript and yarn know, in each form they allow, and any other key as JSON. In `@bemoje/monorepo` it is the type of `Workspace.packageJson`.

  The type it replaces had 28 fields, some of them narrower than a package.json allows. What differs for code that reads one:

  - `workspaces` is the list of patterns or the object `{ packages, nohoist }`. It was the list only.
  - `repository`, `author` and `bugs` are a string or an object, and `funding` can also be a list of those. Each was one of the two.
  - The values of `dependencies`, `devDependencies`, `peerDependencies` and `scripts` are `string | undefined`.
  - A key that is not a known field is JSON (`JsonValue | undefined`), where it was a compile error.
  - New among the known fields: `exports`, `files`, `sideEffects`, `publishConfig`, `peerDependenciesMeta`, `optionalDependencies` and the rest.

### Patch Changes

- 17282fc: `LocaleMonthShortNames` and `LocaleWeekDayShortNames` are tuples of `string` now. They were tuples of `never`, so no value could be assigned to `monthsShort` and `weekdaysShort` of `LocalesMonths` and `LocalesWeeks` without a cast.

## 2.0.3

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

### Patch Changes

- fix build pipeline

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
