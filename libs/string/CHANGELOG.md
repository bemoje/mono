# @bemoje/string

## 5.0.0

### Major Changes

- 4324073: `strCountChars` is gone. Use `countValues` of `@bemoje/iter`, which counts the values of any iterable: `countValues('hello')` gives the same Map.

  The `str` prefix is gone, and no old name is left as an alias.

  Renamed:

  - `strTrimLines`, `strTrimLinesLeft`, `strTrimLinesRight`: `trimLines`, `trimLinesStart`, `trimLinesEnd`.
  - `strPrependLines`: `prefixLines`. `strRemoveEmptyLines`: `removeEmptyLines`. `strRemoveFirstAndLastLine`: `removeFirstAndLastLine`.
  - `strEnsureStartsWith`, `strEnsureEndsWith`: `ensureStartsWith`, `ensureEndsWith`.
  - `endsWithIncompleteUtfPairSurrogate`: `endsWithHighSurrogate`.
  - `strSplitCamelCase`: `splitCamelCase`. It gives the same result on every call, knows letters outside ASCII, splits `'planB2Go'` in three and `'aB'` in two, and leaves `_` with the word before it: `'some_Case'` gives `['some_', 'Case']`.
  - `strUnwrap`: `unwrapText(text, left, right = left)`. It takes off both sides or neither, and has no `flags`: there is no option to ignore case.
  - `unwrapDoubleQuotes(text)`: `unwrapText(text.trim(), '"')`.
  - `strNoConsecutiveEmptyLines(text)`, `strMaxTwoConsecutiveEmptyLines(text)`: `limitEmptyLines(text, 1)`, `limitEmptyLines(text, 2)`. It reads `\r\n` too and writes `\n`, takes a line of whitespace for empty, and counts at the start and the end of the text as anywhere.

  Moved:

  - `countFloatDecimals`: `countDecimals` of `@bemoje/number`. It takes a number only, and is right for one written with an exponent.

  Gone, write instead:

  - `strSortChars`: `[...text].sort().join('')`.
  - `strRemoveDuplicateChars`: `[...new Set(text)].join('')`.
  - `strToCharSet`: `new Set(text)`. `strToSortedCharSet`: `[...new Set(text)].sort().join('')`.
  - `strCountCharOccurances`: `text.split(char).length - 1`. It counts an emoji or a longer text too, where `strCountCharOccurances` threw, and does not throw for `''`.
  - `strToCharCodes`: `Array.from(text, (c) => c.codePointAt(0)!)`, which gives one number for an emoji, not two.
  - `stringLineCount`: `text.split('\n').length`.
  - `strWrapBetween`, `strWrapIn`: `left + text + right`.
  - `strWrapInAngleBrackets`, `strWrapInBraces`, `strWrapInBrackets`, `strWrapInParenthesis`, `strWrapInSingleQuotes`, `strWrapInDoubleQuotes`: a template literal, such as `` `<${text}>` ``.
  - `strRepeat`: `text.repeat(count)`. It cuts a count that is not whole, where `strRepeat` threw.
  - `strReplaceAll`: `text.replaceAll(part, replacement)`. For an empty part it puts the replacement around every character. To ignore case: `text.replaceAll(new RegExp(escapeRegExp(part), 'gi'), replacement)`, with `escapeRegExp` of es-toolkit.
  - `strRemoveNewLines(text, replacement = '')`: `text.replaceAll(/\r?\n/g, replacement)`. Of several `\r` before a `\n` it takes the last only.
  - `strNoConsecutiveWhitespace`: `text.replaceAll(/\s{2,}/g, ' ')`, or `/\s+/g` to make a space of a single tab or newline too.
  - `strSplitAndTrim(text, delimiter)`: `text.split(delimiter).map((part) => part.trim())`, with `.filter(Boolean)` to drop the empty ones.
  - `strIsMultiLine`: `text.includes('\n')`.
  - `strIsLowerCase`, `strIsUpperCase`: `text === text.toLowerCase()`, `text === text.toUpperCase()`.
  - `strParseBoolean`: `text.trim().toLowerCase() === 'true'`.
  - `strPrefixCamelCased(name, prefix)`: `prefix + upperFirst(name)`, with `upperFirst` of es-toolkit. `strToGetterMethodName`, `strToSetterMethodName`: the same with `'get'` and `'set'`.

### Patch Changes

- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.

## 4.0.5

### Patch Changes

- b8d2eb0: The examples of the README import what the package exports and give the results they say.

## 4.0.4

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 4.0.3

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.

## 4.0.2

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.0.1

### Patch Changes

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

### Patch Changes

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 84bfbf6: The examples in the README import from the name the package is installed under (`@bemoje/...`), where they named the repo's own name for it.

## 3.0.4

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
