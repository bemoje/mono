# @bemoje/is

## 5.0.0

### Major Changes

- 9c84da1: - `isChar` is gone: use `string.length === 1`. As a guard it left a string that is no character as `never`.
  - `isDigit` takes any string, and narrows it to `'0' | '1' | ... | '9'`.
  - `isClass` and `isConstructor` narrow to a class that can be constructed: `isClass(value) ? new value() : undefined` compiles. `isNamedFunction` narrows to a function that can be called, whose result is `unknown`.
  - New types `Validator` and `ValidatorResult`, which come from `@bemoje/types`. A validator takes one input, and may return a boolean or a reason, or a promise of it or not: a function that returned `boolean | string` was refused. `undefined` fails, as it did.
  - `ensureThat` with a validator that returns `any` is typed as the value, no longer as a promise, and with one that may return a promise or not as either.
  - The package no longer depends on `@bemoje/types`.

### Minor Changes

- 247df60: `createValidator` makes a validator of a named predicate: a function of its name that tells whether an input is valid, with `valid`, `guard`, `error` and `ensure`. The input may be of any type the predicate takes, not only `unknown`.
- 6844732: New: `isNumber` says whether a value is of the type number. `NaN` and `Infinity` are. It narrows the type.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- bee1afd: `isStringArray`, `isNamedFunctionArray`, `isPosIntArray` and a validator of `IsArrayWhereEach` read a hole of an array as the `undefined` it gives, where they skipped it: `new Array(3)` is no string array.
- e19f253: `isOdd` gives `false` for a number that is no integer (`2.5`, `NaN`, `Infinity`), where it gave `true`.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: A readonly array or record can be handed to the functions and methods that only read it, with no cast: among them `writeExcelFile`, `ensureThat`, `argvHasHelpFlag`, `formatTableForTerminal`, `hasBasename`, `hasExtname`, and the item lists of `Help`.

  `Help.styleAncestorPath` of cli leaves the array it is given as it was, where it took its last part off.

- ee0f802: The TSDoc of `isObjectType` says that an array is one, and `null` and a function are not. That of `isEven` and `isOdd` no longer says that they throw for a fraction: it is neither. That of `dirnameDeep` says that a relative path gives a relative one. No behaviour changes.

## 4.1.3

### Patch Changes

- e073643: `IsFileExt` takes the extension as it is written, not as part of a regular expression: `d.ts` no longer matches `types.dxts`, and `c++` no longer throws.

## 4.1.2

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.
- Updated dependencies [9404e9b]
  - @bemoje/types@5.0.2

## 4.1.1

### Patch Changes

- Updated dependencies [61ea7d5]
  - @bemoje/types@5.0.0

## 4.1.0

### Minor Changes

- 6f5b70f: `isObject` narrows to `Record<string, unknown>` instead of `object`, so the keys of a value it accepts can be read without a cast.

  The examples of `isObjectType` call it by its name.

### Patch Changes

- Updated dependencies [46039c1]
  - @bemoje/types@4.0.1

## 4.0.2

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.0.1

### Patch Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

- Updated dependencies [7992897]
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

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [5ff342d]
- Updated dependencies [e6ca1bd]
- Updated dependencies [6697319]
- Updated dependencies [17282fc]
  - @bemoje/types@3.0.0

## 3.0.3

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.
- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 3.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 3.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Internal refactoring only: callbacks that do nothing but return a value are written as arrow functions without a body. No change in behaviour or in the API.

## 3.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
