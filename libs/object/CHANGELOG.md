# @bemoje/object

## 6.0.0

### Major Changes

- 8d90fd5: `getClassChain` leaves out the target's own class for `Object` and a plain object too: their chain is `[]`, where it was `[Object]`. With `includeSelf: true` it lists `Object` once, not twice. `getSuperClass` gives `undefined` where there is no superclass, where it gave `Object`.
- e1acfdb: The package is cut to what adds something over JS, `@bemoje/iter` and es-toolkit.

  New:

  - `getOrCreate(collection, key, create)`: the value of a key of a Map, a WeakMap or an object, made and stored first when the key is not there. Its type takes `getOrCreate(new Map<string, string[]>(), 'a', () => [])`. It replaces `objGetOrDefault`, and looks only at own keys, so `'constructor'` is no longer found on an empty object. It also replaces `mapGetOrDefault` of the map package, which is gone: `create` gets only the key, and the collection has to be a real Map or WeakMap. For an array it replaces `arrGetOrDefault` of the array package, which is gone, and throws a RangeError for an index that is no whole number from 0.
  - `setPropertyAttributes(object, keys, attributes)` replaces `setEnumerable`, `setNonEnumerable`, `setNonConfigurable`, `setNonWritable` and `setWritable`: `setNonEnumerable(o, 'a', 'b')` is `setPropertyAttributes(o, ['a', 'b'], { enumerable: false })`. It throws for a key that is not own, which used to make a new property, and for `writable` on an accessor, which used to destroy it.

  Renamed:

  - `getKeys(o, options)` is `propertyKeysOf`. `ignoreSymbols` is `type: 'string'`, `ignoreStrings` is `type: 'symbol'`, `ignoreNonEnumerable` is `enumerable: true` and `ignoreEnumerable` is `enumerable: false`. `ignore` takes any iterable, and a number in it. With `chain`, the keys of the prototypes come too. The result is typed `string[]` or `symbol[]` by `type`; it was always both. `getKeysPreset(options)` is `(o) => propertyKeysOf(o, options)`.
  - `iterateObject` is `walkObject`, and its type `IterateObjectYield` is `ObjectNode`. It walks an object that is found at several places at each, and leaves out only one that is inside itself. `propertyPath` is typed as a string, and a key that is empty or holds `.`, `[` or `]` is written `["a.b"]`. `nodeType` says what the value is: `'object'`, `'array'` or `'leaf'`. A value is typed `unknown`: the second type parameter is gone.
  - `hasOwnProperty` is `hasOwn`, and narrows the key to a key of the object. For an array and a record of any string, number or symbol key it gives a plain boolean.
  - `AccessorsDescriptorAttributes` and `ValueDescriptorAttributes` are `PropertyAttributes`.

  Changed:

  - `staticClassKeysOf` keeps a static that the class declares as `name` or `length`, of a frozen class too, leaves out `arguments` and `caller` of a function that is not strict, and takes an abstract class. `StaticClassKeyof` has a number key as its string, and no symbol key.
  - `getOwnProperty` is typed with the value of the property. It was always typed `undefined`.
  - `defineMethod` takes only a function.
  - `defineLazyProperty` keeps the attributes of the property when it stores the value, which used to become enumerable and read-only. It can be assigned, before the first read too, and a read no longer throws on a frozen object or with `configurable: false`: there each read makes the value. It also replaces `objDefineLazyProperty`, whose property was enumerable: pass `{ enumerable: true }`. On a prototype each instance now gets its own value.
  - `constructorOf`, `getClassChain` and `getSuperClass` return classes that can be constructed, typed as `Constructor` of type-fest. `constructorOf` returned `any`.
  - `camelCaseKeys`, `omitValues` and `omitUndefined` take only a plain object, one whose prototype is `Object.prototype` or `null`: a Promise and an iterable do not compile, and an instance of a class throws. Give `{ ...instance }`.
  - `inheritPrototypeMembers` and `inheritStaticMembers` take an abstract class.
  - `omitValues` and `omitUndefined` keep an own `__proto__` key as a key: it used to set the prototype of the result.
  - The result type of `omitValues` and `omitUndefined` leaves out symbol keys, as the result does, keeps a record a record, and has a key optional also where its type and an omitted one overlap with neither the wider.

  Gone, and what to use instead:

  - `toError`: the same function of `@bemoje/fn`.
  - `objGet`, `objHas`, `hasProperty`, `hasPrototypeChainProperty`, `objSet`, `objDelete`, `objGetOrDefaultValue`, `objUpdate`: `o[k]`, `k in o`, `k in Object.getPrototypeOf(o)`, `o[k] = v`, `delete o[k]`, `o[k] ??= v`, `o[k] = f(o[k])`.
  - `deleteNullishPropsMutable`, `filterObjectMutable`, `objOmitKeysMutable`: `filter` and `filterKeys` of `@bemoje/iter`, or `omit` of es-toolkit. They return a copy.
  - `objSortKeys`: `sortKeys` of `@bemoje/iter`, whose order does not depend on the locale, or `sort` to order by the values.
  - `sortKeysLike`: `pick` of es-toolkit, which makes up no missing keys.
  - `mapObjectEntries(o, (key, value) => [newKey, newValue])`: `flatMap(o, (value, key) => [[newKey, newValue]])` of `@bemoje/iter`.
  - `getConfigurableMethodOrGetterKeys`: `propertyKeysOf(o, { type: 'string' }).filter(...)`. `objSize`: `Object.keys(o).length`.
  - `defineProperty`, `defineValue`: `Object.defineProperty`, whose attributes are `false` when left out.
  - `objUpdatePropertyDescriptors`, `objPropertyValueToGetter`: `setPropertyAttributes`, for read-only with `{ writable: false }`.
  - `isAccessorDescriptor`, `isValueDescriptor`, `isMethodValueDescriptor`: `'get' in descriptor`, `'value' in descriptor`, `typeof descriptor.value === 'function'`.
  - `createObjectMerger`, `objAssign`: `Object.assign(target, filter(source, (value) => value != null))`, with `filter` of `@bemoje/iter`. `createArrayMerger`, `arrAssign`: a loop.
  - `objDeepFreeze`: `deepFreeze` of es-toolkit, which takes a cycle and a class.
  - `keysOf`, `valuesOf`, `entriesOf`: the same functions of `@bemoje/iter`. They type a number key, which had the type `never`, give each key with the type of its value, and throw for a Set, an array, an iterator and an instance of a class.
  - `objToMap`: `new Map(entriesOf(o))`, with `entriesOf` of `@bemoje/iter`. `iterableFirstElement`: `const [first] = iterable`.
  - `propertyIsEnumerable`: `isEnumerable`. `getSuperClasses`: `getClassChain`.
  - The types of these functions, and the four parts of `AccessorDescriptor`.

- 7befc01: `defineMethod`, `defineGetter`, `defineSetter` and `defineLazyProperty` take only the attributes (`configurable`, `enumerable`, and `writable` for a method) as their last argument: it can no longer replace the function. The function is typed with the object as `this`, also in `defineAccessors`.

### Minor Changes

- d6e89f4: New `camelCaseKeys`: a copy of an object with its keys in camel case (`'Member no.'` becomes `memberNo`), typed so that each new key keeps the type of its value.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 411292a: `getClassChain` and `getSuperClass` take the class of an object, and its superclasses, from its prototype chain, no longer from a `constructor` property set on it. They find a superclass that was given with `util.inherits`, and no `Object` for a class that extends `null`. For an object without a prototype they no longer throw: the chain is empty and the superclass is `undefined`.
- 1dc338e: - `className` and `constructorOf` take the class of an object from its prototype chain, no longer from a `constructor` property: `className({ constructor: 'a string' })` is `'Object'`, and `constructorOf(Child.prototype)` is `Child`, not its parent. For an object that has no class they throw a `TypeError` that says so.
  - `getClassChain` and `getSuperClass` list no prototype objects for an object of another realm, whose chain ends in that realm's `Object`. An arrow, async or generator function that is no class is taken as an instance of its class, so the superclass of an arrow function is `Object`.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [e1acfdb]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
- Updated dependencies [65c36c0]
  - @bemoje/iter@7.0.0
  - @bemoje/types@6.0.0

## 5.0.2

### Patch Changes

- b8d2eb0: The examples of the README import what the package exports and give the results they say.

## 5.0.1

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.
- Updated dependencies [9404e9b]
  - @bemoje/types@5.0.2

## 5.0.0

### Major Changes

- 60eb7ed: `filterObject`, `mapObjectKeys` and `sortKeys` are gone from `@bemoje/object`: use `filter`, `mapKeys` and `sortKeys` of `@bemoje/iter`, which take an object. `filter` with a boolean predicate gives a `Partial` of the object. The cli uses `filter`.

### Minor Changes

- d8078d8: `entriesOf`, `keysOf` and `valuesOf` take a Map too and give its entries, keys or values.

### Patch Changes

- Updated dependencies [d8078d8]
  - @bemoje/types@5.0.1

## 4.3.0

### Minor Changes

- 61ea7d5: `omitValues(obj, values)` returns a copy of an object without the properties whose value is one of the given values; a key whose type may hold such a value is optional in the type. `omitUndefined(obj)` does the same for `undefined`.

### Patch Changes

- 61ea7d5: The signatures say `any` where they said the type `Any` of `@bemoje/types`, which is removed. The types are the same.
- Updated dependencies [61ea7d5]
  - @bemoje/types@5.0.0

## 4.2.0

### Minor Changes

- 42a1b93: `toError`, from `@bemoje/node`: the thrown value as an Error. An Error as it is; any other value as the `cause` of a new Error with its text as the message, `'Unknown error occurred.'` for `null`, `undefined` and `''` (`0` is `'0'`). It has no type parameter. An Error of another realm is returned as it is where the runtime has `Error.isError` (not Safari or Bun), and it never throws itself (a value with no prototype, a revoked Proxy).

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [46039c1]
  - @bemoje/types@4.0.1

## 4.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 4.1.0

### Minor Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

- 7992897: There is one `filterObject`, in `@bemoje/object`. An export name is now unique across the packages, and both had one.

  - `@bemoje/object`: `filterObject` narrows the result when the predicate is a type guard: `filterObject(obj, (value): value is string => typeof value === 'string')` returns `Partial<Record<keyof T, string>>`. A predicate that returns a boolean gives what it gave before.
  - `@bemoje/iter`: **removed** `filterObject` and the subpath `@bemoje/iter/filterObject`. Import it from `@bemoje/object/filterObject`: its predicate takes `(value, key, obj)`.

### Patch Changes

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
- 6fbd64a: Imports single functions and types from the packages it depends on (`es-toolkit/predicate/isFunction`, `@bemoje/types/Any`) instead of the whole package. Nothing changes in how it is used.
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
