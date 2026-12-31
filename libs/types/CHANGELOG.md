# @bemoje/types

## 6.0.0

### Major Changes

- 65c36c0: - `StringKeyOf` is `ObjectKey`: a key that `Object.keys` gives. A number key is there as its string; it was left out. It gives the keys of each member of a union.
  - New `ObjectValue`: a value that `Object.values` gives.
  - `ObjectEntry` has the number keys too, as their strings, and gives the pairs of each member of a union, not only those of the keys they share.
  - `EntryOf` is gone: use `ObjectEntry`. `EntryOf` let any key go with any value, and gave a number and a symbol key as they are.
  - `AllKeys` and `CommonKeys` give the keys as `Object.keys` does: a number key as its string, no symbol key. They take a readonly array, and are `string[]` where no key is known, as for `[]`. `CommonKeys` has an optional key that every object has, which it left out.

  The package is cut from 90 types to 16. What is left turns a type into another one, or is hard to write again.

  Renamed and fixed:

  - `TStringOfLength` is `StringOfLength`, and `TChar` is `Char`. A string that is no literal, such as `string`, `Uppercase<string>` or a template, stays as it is: it was `never`. Of a union, they give the members of the length. A string of 1000 characters and more works.
  - `StrictlyDeepArray` is `NestedArray`, and `StrictlyDeepObject` is `NestedRecord`, which no longer takes an array or another iterable.
  - `IsAsyncFunction` is `ReturnsPromise`: `boolean` where the function may return a promise, as for a result of `any`, and `false` for one that never returns. It takes only a function.

  Fixed:

  - `Comparator<T>` compares two `T`, no longer two `T[]`: it fits `Array.prototype.sort`.
  - `RemoveArrayElements` takes a union of indices, in any order, in place of a tuple in ascending order: `RemoveArrayElements<T, 0 | 2>`. It takes a readonly array too, and keeps the elements after a rest element. So does `ParametersWithout` take several.
  - `RemoveArgument` keeps a `this` parameter.
  - `OmitValues` makes a key optional also where its type and an omitted one overlap with neither the wider, leaves out symbol keys, keeps a record a record, and gives the copy of each member of a union.

  Gone, and what to use instead (from `type-fest`, unless it says otherwise):

  - `AnyFunction`, `TFunction`: `AnyFunction`, or `(...args: Args) => Result`. `AnyAsyncFunction`: `AnyAsyncFunction`. `AnyConstructor`: `Constructor` or `AbstractConstructor`. `AnyGetter`, `AnySetter`: `() => unknown`, `(value: any) => void`.
  - `Validator`, `ValidatorResult`: those of `@bemoje/is`. The eight other validator types have no replacement.
  - `ValueOf`: `ObjectValue` of this package. `PackageJson`: `PackageJson`. `PickPrimitive<T>`: `ConditionalPick<T, JsonPrimitive | undefined>`. `MapKeys`: `keyof Map<any, any>`. `GenericMap`: `Pick<Map<K, V>, ...>`.
  - `OptionalKeys`, `GetOptional`: `OptionalKeysOf`. `RequiredKeys`, `GetRequired`: `RequiredKeysOf`. `PickOptional`, `PickRequired`: `Pick` of those keys, which goes by the `?` of a key and not by whether its value may be `undefined`.
  - `Optional`, `WithOptional`: `SetOptional`. `WithRequired`: `SetRequired`. `Assign`: `Spread`. `IntersectMany<[A, B]>`: `A & B`.
  - `IsDeepEqual`, `DeepEquals`, `IsStrictEqual`: `IsEqual`. `StrictEquals`: `ExtractExactly`.
  - `EmptyObject`, `Primitive`: the same names. The one here took any value but `null` and `undefined` for an empty object. `JsonDefinedPrimitive`: `Exclude<JsonPrimitive, null>`. `StringKeyObject<V>`: `Record<string, V>`.
  - `Tail`: `ArrayTail`. `RemoveArrayElement<T, I>`: `ArraySplice<T, I, 1>`, or `RemoveArrayElements` of this package. `SetArrayElement<T, I, V>`: `ArraySplice<T, I, 1, [V]>`. `Increment`, `Decrement`: `Sum<T, 1>`, `Subtract<T, 1>`.
  - `TDigits`: `DigitCharacter`. `TDigit<T>`: `T & DigitCharacter`. `TLengthOfString`: `StringLength`. `TNonEmptyString`, `TStringNotOfLength<S, 0>`: `NonEmptyString`.
  - `EmptyTuple`: `readonly []`. `ToMethod`: `Thisify` of `@bemoje/fn`. `AnyPrototype` and `ParametersFirstOptional` have no replacement: neither could do what its name said.
  - `KeyOf<T, X>`, `NumberKeyOf`, `SymbolKeyOf`: `keyof T & X`. `FunctionPrototype`, `NamedFunction`: `Function`. `PredicateFn`, `PredicateFnUnstrict`: `(...args: Args) => boolean | void`. `TStringParser<T>`: `(value: string) => T`. `StringValObject<T>`: `Record<keyof T, string>`. `UnknownValueObject<T>`: `Record<keyof T, unknown>`. `DeepArray`, `DeepObject`: `NestedArray`, `NestedRecord`. The eight `Locale*` types: `TupleOf<12, string>` and `TupleOf<7, string>`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.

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
