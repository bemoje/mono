# @bemoje/composition

## 5.0.4

### Patch Changes

- Updated dependencies [d8078d8]
- Updated dependencies [60eb7ed]
- Updated dependencies [d8078d8]
  - @bemoje/object@5.0.0
  - @bemoje/types@5.0.1

## 5.0.3

### Patch Changes

- 61ea7d5: The signatures say `any` where they said the type `Any` of `@bemoje/types`, which is removed. The types are the same.
- Updated dependencies [61ea7d5]
- Updated dependencies [61ea7d5]
- Updated dependencies [61ea7d5]
  - @bemoje/object@4.3.0
  - @bemoje/types@5.0.0
  - @bemoje/is@4.1.1

## 5.0.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [6f5b70f]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0
  - @bemoje/is@4.1.0
  - @bemoje/tschema@3.1.2
  - @bemoje/types@4.0.1

## 5.0.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/is@4.0.2
  - @bemoje/object@4.1.1
  - @bemoje/tschema@3.1.1

## 5.0.0

### Major Changes

- 7992897: Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

  - **Removed:** `ignoreValuesDefaults`, `inspectDefaults` and `inspectorDefaults`, which are now inside `Inspector`, and the subpaths `@bemoje/composition/InspectorTypes` and `@bemoje/composition/types`.
  - The types of those two files have subpaths of their own: `ClassInspectorMixin`, `IgnoreValueFilter`, `IgnoreValuesOptions`, `InspectFilter`, `InspectorOptions`, `InspectorTarget`, `ParentingTarget` and `ParentingTargetConstructor` (`import type { InspectorOptions } from '@bemoje/composition/InspectorOptions'`).

### Minor Changes

- 11ca701: The types of the inspector and of the prompts can be imported by themselves: `@bemoje/composition/InspectorTypes` and `@bemoje/prompt/PromptTypes`.

  Each lib had two files named `types.ts`, and only one of them could be the `./types` entry of the package. The file that lost is renamed: `inspector/types.ts` is `inspector/InspectorTypes.ts`, and `prompt/core/types.ts` is `prompt/core/PromptTypes.ts`. `@bemoje/composition/types` and `@bemoje/prompt/types` are what they were (the types of parenting, and of suggest), and what the index of each lib exports is unchanged.

### Patch Changes

- Updated dependencies [7992897]
- Updated dependencies [7992897]
- Updated dependencies [7992897]
  - @bemoje/is@4.0.1
  - @bemoje/tschema@3.0.1
  - @bemoje/object@4.1.0
  - @bemoje/types@4.0.0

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

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- d5766c3: The summary of `inspectDefaults`, in its TSDoc and in the README, names node's `inspect` where it said `util.inspect`.
- 97386f2: Two libs load less of `es-toolkit`.

  - `@bemoje/composition`: `Inspector` imports the single functions it uses, not the index and the `compat` build, and tells an object by `isObjectType` of `@bemoje/is`, which is a new dependency.
  - `@bemoje/tscode`: `tsSortImports` sorts by itself, and the lib no longer depends on `es-toolkit`. The order is what it was: by the characters as they are, upper case before lower case, the same on every machine.

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [84bfbf6]
- Updated dependencies [6697319]
- Updated dependencies [e86fa8e]
- Updated dependencies [84bfbf6]
- Updated dependencies [17282fc]
- Updated dependencies [17282fc]
  - @bemoje/is@4.0.0
  - @bemoje/object@4.0.0
  - @bemoje/tschema@3.0.0
  - @bemoje/types@3.0.0

## 3.0.3

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 3.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 3.0.1

### Patch Changes

- d7a97e3: - The built declaration file could import a type from a path inside `node_modules/type-fest`, which does not resolve in a project that installs the package. `OptionsConfigurator` now declares that type (`SetOptional`) itself.
  - Raised the lowest accepted versions of `@sinclair/typebox` (0.34.52), `es-toolkit` (1.53.2) and `mnemonist` (0.40.8).
- fix build pipeline

## 3.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
