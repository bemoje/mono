# @bemoje/config

## 7.0.0

### Major Changes

- 03bb6c6: `ConfigFile` is handed its parts: `new ConfigFile({ store, validator, history?, upgrade? })`, of the interfaces `ConfigStore`, `ConfigValidator`, `ConfigHistory` and `ConfigHistoryEntry`. For a JSON file with a TypeBox schema, write `createConfigFile(schema, filepath, options)` where `new ConfigFile(schema, filepath, options)` was.

  - `ConfigFile<T>` is generic over the content, has no `schema` and no `filepath`, and `new` makes one instance a call, not one a path. `store`, `validator` and `history` are public, and `save` is private.
  - `restore` takes the text of a config, not a path.
  - `JsonFileStrategy` is `JsonFileStore`, whose schema is handled by `JsonFileStoreWithSchema` around it; `SchemaConfigStrategy` is `TypeBoxValidator`. `ConfigDataStrategy` and `ConfigValidationStrategy` are `ConfigStore` and `ConfigValidator`.
  - `ConfigHistory` is `DirectoryHistory`: `new DirectoryHistory(dirpath, { max, extension })`, whose `add(text, date)` and `entries()` replace `add(filepath)` and `filepaths()`. Only files named as it names them, with its extension, are copies: any other in the directory is no longer listed or removed.
  - A file that is no JSON is an error with the line and column.

  `load` writes only when filling in the defaults or `upgrade`, which makes a config of an earlier shape into that of now, changed the content: a file that only lacks `$schema` is left as it is, until the config is changed. A text that `load` writes over is kept in the history. `loadOrDefaults` is new: as `load`, but when there is no config it gives the defaults and writes nothing. `JsonFileStoreWithSchema` saves the schema only beside a file that is there, or is written.

  Fixed:

  - `reset` and `restore` write over an edit made to the file since the instance loaded it, which could stay before.
  - `TypeBoxValidator.applyDefaults` fills in only what is not there. A value of the wrong kind, as `[]` where an object is expected, is refused as written, and no longer turned into another, which passed and was saved. It no longer changes the content it is handed.

  The error of a text that is not JSON is worded anew.

### Patch Changes

- 1c0b0e9: No longer depends on `fs-extra`: `node:fs` is used, so loading the package loads less.

## 6.0.0

### Major Changes

- a98bc0c: Breaking: `JsonFileStrategy.schema` is readonly: a write into the schema through it no longer compiles.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- c7d23a9: Messages and docs say `directory`.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
  - @bemoje/tschema@3.1.4

## 5.0.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [46039c1]
  - @bemoje/tschema@3.1.2

## 5.0.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/tschema@3.1.1

## 5.0.0

### Major Changes

- 749630f: The `history` option of `ConfigFile` is what a `ConfigHistory` is made of, `{ dirpath, max? }`, not an instance: `new ConfigFile(schema, filepath, { history: { dirpath } })`. The instance it makes is still `configFile.history`.

### Minor Changes

- 39a003c: `JsonFileStrategy` takes a JSON Schema of the data: it saves it beside the file (`schemaFilepath`: `config.json` has `config.schema.json`), the file names it by `$schema`, and what is loaded is without it. `ConfigFile` gives it its schema, so an editor such as VS Code describes, completes and checks the config. The schema is saved before the config is loaded, also when the config is not valid. `ConfigDataStrategy.load` takes the path of another file to load, which `ConfigFile.restore` uses.
- acd9dcc: `ConfigFile.load` reads the config, its schema and the newest copy of its history once each: `JsonFileStrategy` keeps what it read (`text`) and a save after a load does not read the file again, and `ConfigHistory.add` takes the content of the file, so that it is not read. `JsonFileStrategy.save` without a load before it always writes.

### Patch Changes

- Updated dependencies [b6f8640]
  - @bemoje/tschema@3.1.0

## 4.1.0

### Minor Changes

- a817773: `ConfigHistory` keeps copies of a config file in a directory. With `new ConfigFile(schema, filepath, { history })`, every config loaded or saved is kept as a copy when it differs from the newest one. `reset()` keeps the config it replaces, and the new `restore(filepath)` replaces the config with a valid one from another file, such as a copy.

## 4.0.0

### Major Changes

- 1785941: `JsonFileStrategy.load()`, and with it `ConfigFile.load()` and `ConfigFile.update()`, throw for a file that is not valid JSON, naming the file. They returned `undefined` and the defaults, and saved those over the file. Without a file they still return `undefined` and the defaults.

### Minor Changes

- bd2d0df: `ConfigFile.reset()` saves the defaults in place of the config, and returns them.

## 3.0.1

### Patch Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

- Updated dependencies [7992897]
  - @bemoje/tschema@3.0.1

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

### Minor Changes

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- Updated dependencies [5ff342d]
- Updated dependencies [e6ca1bd]
- Updated dependencies [84bfbf6]
- Updated dependencies [84bfbf6]
  - @bemoje/tschema@3.0.0

## 2.0.3

### Patch Changes

- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

### Patch Changes

- d7a97e3: Added `upath` to the dependencies: the code of `@mono/os` that is bundled into this package imports it.
- fix build pipeline

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
