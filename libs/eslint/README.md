# @bemoje/eslint

Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**bemojePlugin**](./src/bemojePlugin.ts): The one plugin object that every ready-made config entry of this package registers, under the name `bemoje`. ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the entries share this one. A rule's full name is `bemoje/<rule>`, for an `eslint-disable` comment. `meta.version` is the version of this package.
- [**bemojeRecommended**](./src/bemojeRecommended.ts): The recommended ESLint flat config entry, for any project with no setting: `no-blank-line-between-comment-and-declaration` and `no-self-imports` as errors, `no-bare-rethrow` as a warning. The other rules need something first: see the README.
- [**createRule**](./src/createRule.ts): Helper to create an ESLint rule with a consistent format.
- [**enforceNoBareRethrow**](./src/enforceNoBareRethrow.ts): A ready-made ESLint flat config entry that turns the rule `no-bare-rethrow` on as an error: a caught value is thrown on as an Error, not as it is. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoBlankLineBetweenCommentAndDeclaration**](./src/enforceNoBlankLineBetweenCommentAndDeclaration.ts): A ready-made ESLint flat config entry that turns the rule `no-blank-line-between-comment-and-declaration` on as an error: a block comment over several lines has no blank line between it and the code right after it. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoIndexImports**](./src/enforceNoIndexImports.ts): A ready-made ESLint flat config entry that turns the rule `no-index-imports` on as an error: a name imported from a workspace package comes from the subpath of its file, not from the package's index. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoSelfImports**](./src/enforceNoSelfImports.ts): A ready-made ESLint flat config entry that turns the rule `no-self-imports` on as an error: a file imports its own package by a relative path, not by the package's name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceSplitImports**](./src/enforceSplitImports.ts): A ready-made ESLint flat config entry that turns the rule `split-imports` on as an error: one import declaration per imported name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**noBareRethrow**](./src/noBareRethrow.ts): Disallow throwing a caught value on as it is, as it may be no Error: the parameter of a `catch` clause, or the first parameter of a rejection handler written in place (the first argument of `.catch()`, the second of `.then()`), whatever its name, also through `as`, `!` or `satisfies` and as a branch of `?:`, `??` or `||`. A name is resolved by its scope, so an inner function's own parameter of the same name is not one. An alias, a parameter written to and a handler declared elsewhere are not followed.
- [**noBlankLineBetweenCommentAndDeclaration**](./src/noBlankLineBetweenCommentAndDeclaration.ts): Enforce no blank lines between block comments and the next declaration. A file's header, the comment that nothing comes before, is left alone.
- [**noIndexImports**](./src/noIndexImports.ts): Require a name imported from a workspace package to come from the subpath of the file that exports it, not from the package's index: `import { filterObject } from '@bemoje/object'` becomes `import { filterObject } from '@bemoje/object/filterObject'`. The index loads every file of the package; the subpath loads one. The subpaths are the `exports` of the package's package.json that point at one file.
- [**noSelfImports**](./src/noSelfImports.ts): Require a file to import the files of its own package by a relative path, not by the package's name or a subpath of it: in `@bemoje/object`, `import { filterObject } from '@bemoje/object'` becomes `from './filterObject'`. The fix points at the file of the package's `exports` that the import names: the subpath's, the one file that exports every imported name, or else the index. Where `exports` name no such file, or it is not there, it is only reported.
- [**oneNamedExport**](./src/oneNamedExport.ts): Require a file to export one name. Names are counted, not statements: the overloads of a function are one name, and so are a value and a type of the same name (`export const Foo` and `export type Foo`); `export { a, b }` is two names, and `export { a as b }` is the name `b`. Each name after the one that stays is reported. `export * from` is not counted, so an index file of re-exports is left alone. A default export is not a second name, and it is allowed only as the file's named export under a second name (`export function foo` and `export default foo`), so the export has one name everywhere. The one name is also the name of the file, the part of its base name before the first dot: `src/foo.ts` exports `foo`; with the option `matchFilename: false`, only the names are counted.
- [**splitImports**](./src/splitImports.ts): Require one import declaration per imported name: `import { a, b } from 'mod'` becomes two declarations.
- [**uniqueExportNames**](./src/uniqueExportNames.ts): Require every file that the globs of the option `files` name to have a name that no other of those files has, in another folder. A file exports the name it has (`src/foo.ts` exports `foo`), so two files of the same name are two exports of the same name: with globs of the files in `src/` and `src/types/` of every lib, no two libs export the same name. The name of a file is its base name without the extension, and case counts (`Timer` and `timer` are two names). An `index` file and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted. The globs are from ESLint's cwd, and a glob that starts with `!` leaves files out. The rule reads file names only, never the other files. It lists the files once per lint run, and again when the listing is older than five seconds, so an editor sees a file that was added or renamed.

<!-- EXPORTS_END -->

## Installation

```bash
npm install --save-dev @bemoje/eslint
```

## Features

- ESLint rules for TypeScript projects, written with `@typescript-eslint/utils`
- One plugin object, `bemojePlugin`, that every ready-made config entry shares
- A recommended config, and a ready-made config entry for each rule that fits any file
- Auto-fixable rules where the fix is certain
- ESM flat config

## Usage

Every way in registers the same plugin under the name `bemoje`: a rule's full name, for an `eslint-disable` comment, is `bemoje/<rule>`.

### Recommended

```js
// eslint.config.mjs
import { bemojeRecommended } from '@bemoje/eslint'

export default [bemojeRecommended]
```

### One rule at a time

Each rule that fits any file has a ready-made config entry that turns it on as an error. Import the ones you want and put them in the list: there is no plugin to register and no rule name to type.

```js
// eslint.config.mjs
import { enforceNoBareRethrow, enforceSplitImports } from '@bemoje/eslint'

export default [enforceSplitImports, enforceNoBareRethrow]
```

The entries fit ESLint's own config type, so a typed `eslint.config.ts` (`const config: Linter.Config[] = [...]`) takes them with no cast.

### By hand

Register `bemojePlugin` for a rule's options, or to limit it to `files`:

```js
// eslint.config.mjs
import { bemojePlugin } from '@bemoje/eslint'

export default [
  {
    files: ['src/**/*.ts'],
    plugins: { bemoje: bemojePlugin },
    rules: { 'bemoje/one-named-export': ['error', { matchFilename: false }] },
  },
]
```

### The rules in the recommended config

| Rule                                            | Recommended | Ready-made entry                                 | What it needs first                                                        |
| ----------------------------------------------- | ----------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| `no-blank-line-between-comment-and-declaration` | error       | `enforceNoBlankLineBetweenCommentAndDeclaration` |                                                                            |
| `no-self-imports`                               | error       | `enforceNoSelfImports`                           |                                                                            |
| `no-bare-rethrow`                               | warn        | `enforceNoBareRethrow` (error)                   |                                                                            |
| `split-imports`                                 | no          | `enforceSplitImports`                            | It contradicts ESLint's `no-duplicate-imports` and `import/no-duplicates`. |
| `no-index-imports`                              | no          | `enforceNoIndexImports`                          | It does nothing without workspace packages whose `exports` list subpaths.  |
| `one-named-export`                              | no          | none                                             | A choice of files: set `files` on the config entry.                        |
| `unique-export-names`                           | no          | none                                             | The option `files` (globs), and Node 22.14 or newer.                       |

## Rules

### no-bare-rethrow

Disallows throwing a caught value on as it is: it may be no Error. Not auto-fixable: the fix would add an import that a project may not have.

**Incorrect:**

```ts
try {
  run()
} catch (error) {
  throw error
}
promise.catch((failure) => {
  throw failure as Error
})
```

**Correct:**

```ts
import { toError } from '@bemoje/object/toError'

try {
  run()
} catch (error) {
  throw toError(error)
}
```

This repository throws `toError(error)`; elsewhere, `new Error(String(error), { cause: error })` does.

- A caught value is the parameter of a `catch` clause, or the first parameter of a rejection handler written in place (the first argument of `.catch()`, the second of `.then()`), whatever its name. The thrown name is resolved by its scope: an inner function's own parameter of the same name is not one.
- Any method named `catch` or `then` is taken for a promise's.
- `as`, `<T>`, `!` and `satisfies` around it change nothing, and each branch of `?:`, `??` and `||` is checked.
- Narrowing is not followed: `if (error instanceof Error) throw error` is reported too, and asks for the wrap all the same.
- Not followed: an alias (`const x = error; throw x`), a part of a destructured parameter, a parameter written to (`error = toError(error); throw error`), and a handler declared elsewhere (`p.catch(handler)`).
- Where a caught value must be thrown on as it is (a value a caller compares by identity), say why in an `eslint-disable` comment.

### no-blank-line-between-comment-and-declaration

Enforces that there are no blank lines between a block comment (JSDoc or multi-line) and the declaration it documents. Auto-fixable.

**Incorrect:**

```ts
/**
 * Adds two numbers.
 */

export function add(a: number, b: number) {
  return a + b
}
```

**Correct:**

```ts
/**
 * Adds two numbers.
 */
export function add(a: number, b: number) {
  return a + b
}
```

Single-line block comments and line comments between the block comment and the declaration are ignored.

A file's header is left alone: the block comment that nothing comes before (a shebang line aside) is about the file, so it keeps the blank line after it.

### no-index-imports

Requires a name imported from a workspace package to come from the subpath of the file that exports it, not from the package's index. The index loads every file of the package; the subpath loads one, so tests load fewer modules and a watch session reruns fewer tests. Auto-fixable.

**Incorrect:**

```ts
import { filterObject } from '@bemoje/object'
import type { ValueOf } from '@bemoje/types'
```

**Correct:**

```ts
import { filterObject } from '@bemoje/object/filterObject'
import type { ValueOf } from '@bemoje/types/ValueOf'
```

- Only an import of a package name with no subpath (`pkg`, `@scope/pkg`) is looked at, and only when the package is a workspace: the one that node finds in a `node_modules` folder from the linted file is a link whose real path is not inside a `node_modules` folder. An installed package, and a workspace that imports itself, are left alone.
- The subpaths are the `exports` of the package's `package.json` whose value is a string and whose key has no `*`. The rule follows each name from the index (`exports['.']`) through its re-exports (`export * from './x'`, `export { a as b } from './x'`) and takes the deepest file on the way that has a subpath and exports the name by the same name. A file that is not a subpath itself may be reached through a folder index that is one: a name declared in `src/lib/helpers/findCommand.ts` moves to the subpath `./helpers` of `src/lib/helpers/index.ts`.
- A name that is declared in the index, renamed on the way, or a default export further down stays on the index, and so do default and namespace imports.
- When every name of a declaration moves to the same subpath, only the module path changes. Otherwise the declaration is split into one declaration per name, each from where it goes. A declaration with a comment inside is reported and not fixed, so the comment is not lost.
- What the rule found for a package is kept until a file it read for it changes, so an editor sees new exports.
- `export ... from 'pkg'`, `import('pkg')` and `require('pkg')` are not looked at.

### no-self-imports

Requires a file to import the files of its own package by a relative path, not by the package's name or a subpath of it. Auto-fixable where the package's `exports` name the file.

**Incorrect** (in `@bemoje/object`):

```ts
import { filterObject } from '@bemoje/object'
import { mapObject } from '@bemoje/object/mapObject'
```

**Correct:**

```ts
import { filterObject } from './filterObject'
import { mapObject } from './mapObject'
```

- The package is the nearest `package.json` above the file that has a name; one that is not JSON leaves the file's package unknown. `import`, `export ... from`, `import()`, `require()` and `import x = require()` of a string are looked at.
- The fix points at the file of the subpath in `exports`; for the package name, at the one subpath that exports every imported name (as `no-index-imports` finds it), or else the index (`exports['.']`, or `exports` that are one path). Without such a file, or when it is not there (`exports` of a build, `./dist/...`), the import is reported and not fixed.

### one-named-export

Requires a file to export one name. Not auto-fixable.

**Incorrect:**

```ts
// src/foo.ts
export type FooOptions = { verbose: boolean }
export function foo(options: FooOptions) {}
```

**Correct:**

```ts
// src/foo.ts
import type { FooOptions } from './types/FooOptions'
export function foo(options: FooOptions) {}
```

- Names are counted, not statements: the overloads of a function are one name, and so are a value and a type of the same name (`export const Foo` and `export type Foo`). `export { a, b }` and `export { a, b } from './x'` are two names, and `export { a as b }` is the name `b`. Type exports count like value exports.
- Each name after the first is reported, once.
- `export * from` is not counted, so an index file of re-exports is left alone. `export * as ns from` is the name `ns`.
- A default export is not a second name, and it is allowed only as the file's named export under a second name: `export function foo() {}` with `export default foo` or `export { foo as default }`, so the export has one name everywhere. Any other default export is reported: `export default function () {}`, `export default <expression>`, a default export of a name the file does not export by name, and `export { default } from './x'`.
- Option `matchFilename` (default `true`): the one name is also the name of the file, the part of its base name before the first dot. `src/foo.ts` exports `foo`; a file that exports `foo` and other names keeps `foo` and has the others reported. With `false`, only the names are counted:

```js
{ rules: { 'bemoje/one-named-export': ['error', { matchFilename: false }] } }
```

### unique-export-names

Requires each of the files that the globs of the option `files` name to have a name that no other of them has in another folder. Where a file exports the name it has (`src/foo.ts` exports `foo`), two files of the same name are two exports of the same name. Not auto-fixable.

```js
{
  files: ['libs/*/src/*.ts', 'libs/*/src/types/*.ts'],
  rules: { 'bemoje/unique-export-names': ['error', { files: ['libs/*/src/*.ts', 'libs/*/src/types/*.ts'] }] },
}
```

With `libs/iter/src/filterObject.ts` and `libs/object/src/filterObject.ts`, both are reported: `"filterObject" is also exported by libs/object/src/filterObject.ts. A name is exported by one file only: rename one of them.`

- The globs are from ESLint's cwd. A glob that starts with `!` leaves files out. With no globs, the default, the rule does nothing.
- The name of a file is its base name without the extension, and case counts: `Timer` and `timer` are two names. Two files of one lib count too (`src/Foo.ts` and `src/types/Foo.ts`).
- An `index` file and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted.
- A file is reported once: on the export that has its name, else on its first token. Every other file of its name is listed.
- The rule reads file names only, never the other files. It lists the files once for a lint run, with Node's `fs.globSync` (Node 22.14 or newer), and again when the listing is older than five seconds, so an editor sees a file that was added or renamed.
