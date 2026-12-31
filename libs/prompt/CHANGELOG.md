# @bemoje/prompt

## 5.0.0

### Major Changes

- 0bf7a98: Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

  Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- c88bc5c: `AutocompleteMultiselectPrompt`: ctrl+c or escape while a validation is pending cancels the prompt at once. Every other key does nothing until the validation settles.
- 91d6d91: `AutocompleteMultiselectPrompt`: a validation that settles after the prompt has ended, as after an abort of its signal, no longer draws it again, changes its `state`, writes a line break or turns raw mode off.
- b8bfed1: `AutocompleteMultiselectPrompt`: aborting the signal of a prompt that was submitted or cancelled no longer writes a line break, turns raw mode off (also under a later prompt) or changes its `state`.
- 42d284b: A closed AutocompleteMultiselectPrompt leaves no listener on its input, so it no longer acts on the keys of a later prompt: its second key could submit that one. A return and line feed is one space, not two. It turns on bracketed paste while open, so that what is pasted never submits, also when it arrives in parts.
- 7a490c1: `AutocompleteMultiselectPrompt`: ctrl+d on an empty line, or the end of the input, cancels the prompt. Before, it was left half open and never resolved.
- e83e5e5: A line break typed or pasted into AutocompleteMultiselectPrompt, or in a text it starts with or takes from its history, is a space: it no longer drops what is before it, and a pasted return that text follows no longer submits.
- 66fea93: AutocompleteMultiselectPrompt reads an input that gives strings, as after `setEncoding`, instead of throwing on the first key. What is thrown while it is open, as by drawing it or by its options function, now closes it and rejects, instead of leaving it half-open.
- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [0bf7a98]
  - @bemoje/fn@4.0.0

## 4.2.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.

## 4.2.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- a650885: In `AutocompleteMultiselectPrompt`, the cursor shows where it is in what is typed: after left arrow or home, it showed at the start, though text was typed at its place.

## 4.2.0

### Minor Changes

- 1b86506: `isCancel` of `@bemoje/prompt` tells whether a prompt of it was cancelled. bfind and pkg-runner ask it: Ctrl+C in their prompt was not taken for a cancel where clack was loaded twice, as when they run from source in a folder whose drive letter is lower case.
- 3c88b32: `AutocompleteMultiselectPrompt` takes `secondConfirm`, a ctrl key that submits as enter does (`confirmedWithSecond` tells it was used), and `history`, which page up/down type. `noMatches` says what shows when nothing matches, or that nothing does. The hint line wraps to the width of the terminal.

## 4.1.0

### Minor Changes

- aaf7bc5: `AutocompleteMultiselectPrompt`: the autocomplete multiselect prompt of `@clack/prompts` as a class, where ctrl+a (de)selects every option shown and enter with nothing selected selects the one at the cursor, or every option shown. Its `options` may be a function, which finds the options for what is typed, `footer` gives lines to show under the options, `initialUserInput` what is typed when it opens, and `refresh()` shows the options found after `options` returned, as by a search in the background.

## 4.0.1

### Patch Changes

- 3a27c94: The declarations of `searchCheckbox` import its `context` type from `@inquirer/type`, a dependency now, so they resolve when installed.

## 4.0.0

### Major Changes

- 7c5d6e8: `@bemoje/prompt` is built on `@inquirer/core`, and keeps only what `@inquirer/prompts` does not have. For the other prompts, use `@inquirer/prompts`.

  - Removed: `prompt` and every prompt class (`TextPrompt`, `SelectPrompt`, `AutocompleteMultiselectPrompt`, `SearchPrompt` and the others), `AbstractUserPrompt`, `runSearchPrompt`, `createSearchPromptObject`, `getSearchPromptMetaData`, `PROMPT_META_DATA`, `initChoices`, `suggestDefault`, `regExact`, `regStartsWith`, `regIncludes`, and their types. It no longer depends on `prompts`.
  - New: `searchCheckbox({ message, choices, pageSize, required })`, a checkbox narrowed by typing: tab checks, enter submits, and it resolves to the values checked. Its config is the type `SearchCheckboxConfig`.
  - New: `keywordSource(choices)`, a `source` for the `search` prompt of `@inquirer/prompts` that ranks and highlights by keywords, as `suggestDefault` did.
  - New: `rankByKeywords(term, names)`, that ranking: a whole word first, then the start of one, then anywhere, with the flags `!C` and `!R`.

- 7992897: Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

  - **Removed:** the subpaths `@bemoje/prompt/PromptTypes`, `@bemoje/prompt/types` and `@bemoje/prompt/common`. Each type and function of theirs has a subpath of its own: `import type { TStyle } from '@bemoje/prompt/TStyle'`. Importing from `@bemoje/prompt` is as before.
  - **Renamed:** the function `searchPrompt` is `runSearchPrompt`. It differed from the class `SearchPrompt` by case alone, which no two files of one folder can do on Windows and macOS. `prompt.search()` and `SearchPrompt` are as before.
  - **Removed:** the re-exports of the `Locale*` types of `@bemoje/types` (`LocalesMonths`, `LocalesWeeks`, `LocaleMonthNames` and the other five). An export name is now unique across the packages: import them from `@bemoje/types`.

### Minor Changes

- 11ca701: The types of the inspector and of the prompts can be imported by themselves: `@bemoje/composition/InspectorTypes` and `@bemoje/prompt/PromptTypes`.

  Each lib had two files named `types.ts`, and only one of them could be the `./types` entry of the package. The file that lost is renamed: `inspector/types.ts` is `inspector/InspectorTypes.ts`, and `prompt/core/types.ts` is `prompt/core/PromptTypes.ts`. `@bemoje/composition/types` and `@bemoje/prompt/types` are what they were (the types of parenting, and of suggest), and what the index of each lib exports is unchanged.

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
- 17282fc: `suggestDefault`, which filters the choices of `prompt.autocomplete()` and `prompt.autocompleteMultiselect()`:

  - It now highlights what matched in the titles, as it was meant to: in red where a word is the keyword, in magenta where a word starts with it, and in cyan where a word contains it.
  - A first keyword `!C` makes the search case sensitive. It replaces `!I`, which did nothing: letter casing is ignored by default.
  - The flags of the first keyword combine: `!CR` is case sensitive and takes the keywords as regular expressions.

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 4e5e55c: Fixes to the autocomplete prompts, `clone()` and the search prompt:

  - `prompt.autocomplete()`: `run()` returns an empty string when the first choice (`>>`, which selects nothing) is selected. It returned the title of that choice, with the color codes it is shown in.
  - `prompt.autocompleteMultiselect()`: `run()` leaves that first choice out of the answer. It was in it as an empty string.
  - `clone()` carries over the fields that a subclass adds, as they are. The clone of a subclass had them at their initial values.
  - `createSearchPromptObject` and `searchPrompt` no longer write the defaults into the `filtering` object they are given.

- 17282fc: Fixes to `run()` and `clone()` of the prompts:

  - `run()` returns the answer also after `.name()` was called. It returned `undefined` for every name but the default one.
  - `prompt.select()` and `prompt.multiselect()` find the selected choices by their value, so choices that are given a `value` of their own work. `run()` threw for them.
  - `run()` of those two returns `undefined` when the prompt is cancelled, like the other prompts. It threw a `TypeError`.
  - `clone()` keeps the streams set with `.stdin()` and `.stdout()`. It made copies of them that read and wrote nothing.
  - `DatePrompt.locales()` can be called without a cast: the short month and weekday names it takes are typed as strings.

- 17282fc: Fixes to the search prompt (`searchPrompt`, `createSearchPromptObject` and `prompt.search()`):

  - A `render` function gets the arguments that its type says: the words of a choice, pre-rendered if `preRender` is given, and the keywords. It got the words twice, plain and pre-rendered, in place of the keywords.
  - `searchPrompt(data, { render, preRender })` no longer throws. `prompts` called the two functions itself, without arguments.
  - `searchPrompt(data)` no longer throws when it is given no options.
  - `input` of the result is what was typed. With a `|` or a stop sequence in it, it was only the last of the parts, put together again with extra spaces. `metadata.originalInput` and `metadata.input` are corrected the same way.
  - On a `SearchPrompt`, `.choices()`, `.searchStopSequence()`, `.filtering()`, `.preRender()` and `.render()` can be called more than once. The second call threw.
  - `clone()` of a `SearchPrompt` keeps its choices and those options. The clone had none and could not be run.
  - The documented defaults are the real ones: `limit` is 30, `searchStopSequence` is `' -- '`, and letter casing is ignored when `filtering.caseSensitive` is false.

- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [6697319]
- Updated dependencies [e86fa8e]
- Updated dependencies [17282fc]
- Updated dependencies [17282fc]
  - @bemoje/object@4.0.0
  - @bemoje/types@3.0.0

## 2.0.3

### Patch Changes

- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Rebuilt with the current versions of the libraries that are bundled into it. Its own code changed in style at most: no change in its own behaviour or API.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
