# @bemoje/eslint

## 6.0.2

### Patch Changes

- b8d2eb0: The examples of the README import what the package exports and give the results they say.
- Updated dependencies [b8d2eb0]
  - @bemoje/object@5.0.2

## 6.0.1

### Patch Changes

- 60eb7ed: The examples of `no-index-imports`, `no-self-imports` and `unique-export-names` use `filter` of `@bemoje/iter`, which took the place of `filterObject`.
- Updated dependencies [d8078d8]
- Updated dependencies [60eb7ed]
  - @bemoje/object@5.0.0

## 6.0.0

### Major Changes

- 1836909: One plugin, and a recommended config of three rules.

  - `eslintPluginBemoje()` and its type `EslintPluginBemoje` are removed. Register `bemojePlugin` under the name `bemoje` instead: `plugins: { bemoje: bemojePlugin }`.
  - A rule is `bemoje/<rule>` everywhere, no longer `eslint-plugin-bemoje/<rule>`. Change it in `eslint-disable` comments too.
  - `configs.recommended` is now the export `bemojeRecommended`, a flat config entry: `export default [bemojeRecommended]`. It holds `no-blank-line-between-comment-and-declaration` and `no-self-imports` as errors and `no-bare-rethrow` as a warning. `split-imports` and `no-index-imports` are no longer in it: add `enforceSplitImports` or `enforceNoIndexImports` for them.
  - `bemojePlugin.meta.version` is the version of the package (it was a fixed `2.1.2` on the removed plugin).

## 5.0.1

### Patch Changes

- 61ea7d5: The README example of `no-index-imports` imports `ValueOf`, as `Any` of `@bemoje/types` is removed.
- Updated dependencies [61ea7d5]
- Updated dependencies [61ea7d5]
  - @bemoje/object@4.3.0

## 5.0.0

### Major Changes

- 4884876: `one-named-export`: the option `matchFilename` is `true` by default, so the one name is the file's name. Set it to `false` to count only the names.

  The rule `no-self-imports` (and its entry `enforceNoSelfImports`): a file imports its own package by a relative path, not by the package's name or a subpath of it. With `--fix`, the path of the file that the package's `exports` name, where it is there. The recommended config has it as an error.

  A failure to read a package.json other than its absence is thrown as an Error, a thrown value that is no Error as its `cause`.

  The rule `no-bare-rethrow` (and its entry `enforceNoBareRethrow`): a caught value is not thrown on as it is, as it may be no Error. The recommended config has it as an error.

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0

## 4.0.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.0.0

### Major Changes

- f5cc6dd: - The plugin and its config entries are typed with ESLint's own types: `bemojePlugin` and what `eslintPluginBemoje()` returns are an `ESLint.Plugin`, and `enforceNoBlankLineBetweenCommentAndDeclaration`, `enforceNoIndexImports` and `enforceSplitImports` are a `Linter.Config`. The package's own copies of those types are gone: `RuleForEslint`, `PluginForEslint`, `ConfigForEslint`, the helper `ruleForEslint` and the subpath `@bemoje/eslint/ruleForEslint` are removed. With ESLint 8, which ships no types, `@types/eslint` is needed for them.
  - `no-index-imports` follows a re-export as TypeScript resolves it: `export * from './x.js'` finds `x.ts`, and `./x.mjs` finds `x.mts`. In a project that writes its imports that way the rule said nothing for those names, and now reports them. Three rare cases changed with it: a path with no extension no longer finds a file that is there only as `.mts`, `.cts`, `.mjs` or `.cjs`; where both `x.ts` and `x.js` are there, `./x.js` leads to `x.ts`; and a path written as `./x.d.ts` is not followed.
  - `no-index-imports` notices a file that appears where a re-export pointed and found nothing. In a long-lived ESLint process, as in an editor, it only noticed once another file changed.

### Minor Changes

- 7992897: Two new rules, for a project where a file exports one name and is named as it (`src/foo.ts` exports `foo`).

  - `one-named-export` reports a file that exports more than one name, on each name after the first. Names are counted, not statements: the overloads of a function are one name, and so are a value and a type of the same name. `export * from` is not counted, so an index of re-exports is left alone. A default export is allowed only as the file's named export under a second name (`export function foo` and `export default foo`), so the export has one name everywhere; any other default export is reported. With `{ matchFilename: true }` the one name is also the name of the file.
  - `unique-export-names` reports a file whose name another file has, in another folder, among the files that the globs of its option `files` name (from ESLint's cwd; a glob that starts with `!` leaves files out): `['libs/*/src/*.ts', 'libs/*/src/types/*.ts']` makes sure that no two libs export the same name. An index and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted. The rule reads file names only, lists the files once per lint run, and lists them again after five seconds in an editor. It lists them with Node's own `fs.globSync`, so it needs Node 22.14 or newer.

  Neither is in the recommended config of `eslintPluginBemoje()`: both are for the files a project chooses. Turn them on in a config block with `files`.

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

- 6804cf8: New rule `no-index-imports` (full name `bemoje/no-index-imports`, auto-fixable): a name imported from a workspace package comes from the subpath of the file that exports it, not from the package's index, so that one file is loaded and not every file of the package. `import { filterObject } from '@bemoje/object'` becomes `import { filterObject } from '@bemoje/object/filterObject'`. The subpaths are the `exports` of the package's package.json that point at one file; installed packages are left alone. Turn it on with the ready-made config entry `enforceNoIndexImports`, or with `'bemoje/no-index-imports': 'error'` where the plugin is registered. The `recommended` config of `eslintPluginBemoje()` now includes it.

### Patch Changes

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.

## 2.2.0

### Minor Changes

- 3dfecf8: TypeScript 6.0 is accepted as a peer dependency: the range is now `>=4.8.4 <6.1.0`, which is what `@typescript-eslint/utils` 8.74 supports.

## 2.1.8

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.1.7

### Patch Changes

- fix build pipeline

## 2.1.6

### Patch Changes

- Declared `eslint` and `typescript` as peer dependencies. The published package left them out, so a package manager warned on every install that it does not provide what `@typescript-eslint/utils` asks for.

## 2.1.2

### Patch Changes

- `no-blank-line-between-comment-and-declaration`: a file's header is left alone. The block comment that nothing comes before (a shebang line aside) is about the file, not about the first declaration, so a blank line after it is no longer reported or removed. Before, the fix glued the header onto the first declaration, and an editor then showed the file's header as that declaration's documentation.

## 2.1.1

### Patch Changes

- Everything this package offers for a config now fits ESLint's own config type, so a typed `eslint.config.ts` (`const config: Linter.Config[] = [...]`) takes it with no cast: `enforceSplitImports`, `enforceNoBlankLineBetweenCommentAndDeclaration`, `bemojePlugin` and what `eslintPluginBemoje()` returns. Before, each was a type error there, because a rule typed by typescript-eslint does not fit ESLint's rule type.
- `eslintPluginBemoje().configs.recommended` is now a config that works: its `rules` turn every rule on (`'eslint-plugin-bemoje/<rule>': 'error'`). It held the rule objects themselves, which ESLint refuses as a config.

## 2.1.0

### Minor Changes

- A ready-made config entry per rule: `enforceSplitImports` and `enforceNoBlankLineBetweenCommentAndDeclaration`. Import one and put it in the list a config exports, with no plugin to register and no rule name to type. They share the plugin object `bemojePlugin`, under the name `bemoje`. `eslintPluginBemoje()` is unchanged.

### Patch Changes

- `split-imports`: a name with a `type` modifier inside the braces (`import { type A, b }`) became a default import (`import type A`); it now keeps its braces. An import named `type` is no longer taken for a type import. The module path keeps its quotes, a missing semicolon stays missing, and import attributes are kept. A declaration with a comment inside its braces is reported but not fixed, so the comment is not lost.
- `no-blank-line-between-comment-and-declaration`: only the comment right before the code is judged, so a file header followed by a blank line and another comment is no longer reported. The error is shown where the gap is, not on the first line of the file. The fix works with Windows line endings and with a blank line that holds spaces, and removes only the gap it reported.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
