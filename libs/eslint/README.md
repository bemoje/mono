# @bemoje/eslint

Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**bemojePlugin**](./src/bemojePlugin.ts): The one plugin object that every ready-made config entry of this package registers, under the name `'bemoje'`. ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the entries share this one. A rule's full name is `'bemoje/<rule>'`, for an `eslint-disable` comment. Its metadata holds the version of this package.
- [**bemojeRecommended**](./src/bemojeRecommended.ts): The recommended ESLint flat config entry, for any project with no setting: `no-blank-line-between-comment-and-declaration` and `no-self-imports` as errors, `no-bare-rethrow` as a warning. The other rules need something first: see the README.
- [**createRule**](./src/createRule.ts): Helper to create an ESLint rule with a consistent format.
- [**enforceNoBareRethrow**](./src/enforceNoBareRethrow.ts): A ready-made ESLint flat config entry that turns the rule `no-bare-rethrow` on as an error: a caught value is thrown on as an Error, not as it is. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoBlankLineBetweenCommentAndDeclaration**](./src/enforceNoBlankLineBetweenCommentAndDeclaration.ts): A ready-made ESLint flat config entry that turns the rule `no-blank-line-between-comment-and-declaration` on as an error: a block comment over several lines has no blank line between it and the code right after it. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoIndexImports**](./src/enforceNoIndexImports.ts): A ready-made ESLint flat config entry that turns the rule `no-index-imports` on as an error: a name imported from a workspace package comes from the subpath of its file, not from the package's index. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceNoSelfImports**](./src/enforceNoSelfImports.ts): A ready-made ESLint flat config entry that turns the rule `no-self-imports` on as an error: a file imports its own package by a relative path, not by the package's name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceSplitImports**](./src/enforceSplitImports.ts): A ready-made ESLint flat config entry that turns the rule `split-imports` on as an error: one import declaration per imported name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**exampleLink**](./src/exampleLink.ts): Require the example of an export to be linked in one way: the file imports the example file named after it, and the TSDoc of the export links to it with a `@see`, both or none. An example file imports what it shows by a relative path, and everything else from a package, as a user does. The options name the folder of the source, the folder of the examples beside it, and what stands before the extension of an example file.
- [**maxCommentLineLength**](./src/maxCommentLineLength.ts): Limit the length of a line that a `//` comment stands on, code included: 80 characters, or as many as its option says. A directive has no limit, nor has a line with a web address too long for a line of its own: neither can be shortened.
- [**noBannerComments**](./src/noBannerComments.ts): Disallow a banner in a comment: a line that opens or closes with a row of marks. A file whose parts need marking is more than one file.
- [**noBareRethrow**](./src/noBareRethrow.ts): Disallow throwing a caught value on as it is, as it may be no Error: the parameter of a `catch` clause, or the first parameter of a rejection handler written in place (the first argument of a catch call, the second of a then call), whatever its name, also through `as`, `!` or `satisfies` and as a branch of `?:`, `??` or `||`. A name is resolved by its scope, so an inner function's own parameter of the same name is not one. An alias, a parameter written to and a handler declared elsewhere are not followed.
- [**noBlankLineBetweenCommentAndDeclaration**](./src/noBlankLineBetweenCommentAndDeclaration.ts): Enforce no blank lines between block comments and the next declaration. A file's header, the comment that nothing comes before, is left alone.
- [**noCodeNamesInComments**](./src/noCodeNamesInComments.ts): Disallow a comment to name code, a file or an address: a rename or a move leaves it false, and nothing fails. In backticks a parameter or type parameter of the declaration it is on may be named, and a word of the language. Options allow names from outside the project, and say the names of its own folders and packages, whose paths a word does not show by its shape.
- [**noIndexImports**](./src/noIndexImports.ts): Require a name imported from a workspace package to come from the subpath of the file that exports it, not from the package's index: `import { filter } from '@bemoje/iter'` becomes `import { filter } from '@bemoje/iter/filter'`. The index loads every file of the package; the subpath loads one. The subpaths are the `exports` of the package's package.json that point at one file.
- [**noSelfImports**](./src/noSelfImports.ts): Require a file to import the files of its own package by a relative path, not by the package's name or a subpath of it: in `@bemoje/iter`, `import { filter } from '@bemoje/iter'` becomes `from './filter'`. The fix points at the file of the package's `exports` that the import names: the subpath's, the one file that exports every imported name, or else the index. Where `exports` name no such file, or it is not there, it is only reported.
- [**noTemplateDisable**](./src/noTemplateDisable.ts): Disallow the directives of ESLint in the markup of a `.vue` file, but for an `eslint-disable-next-line` that names its rules. No such directive turns this rule off: one that names it is reported too.
- [**noUncheckedFsWrites**](./src/noUncheckedFsWrites.ts): Require the path of every call that writes or removes through node's file system modules or `fs-extra` to come straight from a function that checks it, which the options name: called in place, or in a `const` above. The path of a temp folder that is made there and then needs no check. A function is known by what the file imports, whatever it is called there, and one that is handed on without a call is reported too.
- [**oneNamedExport**](./src/oneNamedExport.ts): Require a file to export one name. Names are counted, not statements: the overloads of a function are one name, and so are a value and a type of the same name (`export const Foo` and `export type Foo`); `export { a, b }` is two names, and `export { a as b }` is one, the new one. Each name after the one that stays is reported. `export * from` is not counted, so an index file of re-exports is left alone. A default export is not a second name, and it is allowed only as the file's named export under a second name (`export function foo` and `export default foo`), so the export has one name everywhere. The one name is also the name of the file, the part of its base name before the first dot; with the option `matchFilename: false`, only the names are counted.
- [**splitImports**](./src/splitImports.ts): Require one import declaration per imported name: `import { a, b } from 'mod'` becomes two declarations.
- [**tsdocOnlyOnExports**](./src/tsdocOnlyOnExports.ts): Allow a block comment only as the TSDoc of an exported declaration or of a part of one: a member that is not private, a property, a parameter, and the members of what the file declares and the export takes, returns or holds. In a `.vue` file the component is the export, and its parts are the members of what its compiler macros take.
- [**tsdocTags**](./src/tsdocTags.ts): Allow only the TSDoc tags of the option, none with a type: a type is what the signature says. Another option says for a tag that is refused why it is, and what to write in its place.
- [**uniqueExportNames**](./src/uniqueExportNames.ts): Require every file that the globs of the files option name to have a name that no other of those files has, in another folder. A file exports the name it has, so two files of the same name are two exports of the same name: with globs of the public files of every lib, no two libs export the same name. The name of a file is its base name without the extension, and case counts (`'Timer'` and `'timer'` are two names). An index file and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted. The globs are from ESLint's cwd, and a glob that starts with `!` leaves files out. The rule reads file names only, never the other files. It lists the files once per lint run, and again when the listing is older than five seconds, so an editor sees a file that was added or renamed.

<!-- EXPORTS_END -->

## Installation

```bash
npm install --save-dev @bemoje/eslint
```

## Features

- ESLint rules for TypeScript projects, written with `@typescript-eslint/utils`
- One plugin object, `bemojePlugin`, that every ready-made config entry shares
- A recommended config, and a ready-made config entry for each rule that is no matter of choice
- Rules that keep comments few, local and about intent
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

Each rule that is no matter of choice has a ready-made config entry that turns it on as an error. Import the ones you want and put them in the list: there is no plugin to register and no rule name to type.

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
| `tsdoc-only-on-exports`                         | no          | none                                             | A choice: see [the rules about comments](#the-rules-about-comments).       |
| `tsdoc-tags`                                    | no          | none                                             | The tags are a choice.                                                     |
| `no-code-names-in-comments`                     | no          | none                                             | The options: names from outside, and folders and scope of the project.     |
| `max-comment-line-length`                       | no          | none                                             | A choice of width.                                                         |
| `no-banner-comments`                            | no          | none                                             | A choice.                                                                  |
| `no-template-disable`                           | no          | none                                             | `vue-eslint-parser`, for `.vue` files.                                     |
| `no-unchecked-fs-writes`                        | no          | none                                             | The options: your functions that check a path.                             |
| `example-link`                                  | no          | none                                             | Example files in a folder beside the source.                               |

### The rules about comments

A comment says what the code cannot: why, a consequence, a constraint from outside. It names no other code, as a rename leaves it false and nothing fails. None of these rules is auto-fixable. They are made to be on together, as warnings:

```js
{
  plugins: { bemoje: bemojePlugin },
  rules: {
    'bemoje/tsdoc-only-on-exports': 'warn',
    'bemoje/tsdoc-tags': 'warn',
    'bemoje/no-code-names-in-comments': ['warn', { allow: ['TypeScript', 'node_modules', 'package.json'] }],
    'bemoje/max-comment-line-length': 'warn',
    'bemoje/no-banner-comments': 'warn',
    'bemoje/no-template-disable': 'warn',
    'bemoje/example-link': 'warn',
  },
}
```

Each reports a comment once, at its first line, so one `eslint-disable-next-line` above it covers the whole comment. Line comments that follow each other are one comment.

## Rules

### example-link

Requires the example of an export to be a file of its own, `examples/<name>.example.ts`, linked in one way from `src/<name>.ts`: a type import, and a `@see` in the TSDoc of the export. The compiler fails when the example is gone.

```ts
import type * as example from '../examples/foo.example'

/**
 * What it is for.
 *
 * @see {@link example}
 */
export function foo() {}
```

- The import and the link come together, the import leads to the example named after the file, and the link is on the export named as the file. A file with neither is left alone.
- An example file imports what it shows by its name, from its file in `src/` at any depth (`import { foo } from '../src/foo'`). It imports nothing else by a relative path.
- Options `source` (default `'src'`), `examples` (`'examples'`) and `prefix` (`'example'`): the names of the two folders, and what stands before the extension of an example file.
- The rule reads only the file it lints: that an example is linked by no file is not seen.

### max-comment-line-length

Limits the length of a line that a `//` comment stands on, code included, to the option `max` (default `80`). A directive has no limit, nor has a line with a web address that does not fit on a line of its own. A block comment is not looked at.

```js
{ rules: { 'bemoje/max-comment-line-length': ['warn', { max: 100 }] } }
```

### no-banner-comments

Disallows a comment line that opens or closes with a row of three or more of the same mark: `// --- Utils ---`, `// ==========`. An `@example` is not looked at, nor a sentence that opens or closes with `===`.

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
import { toError } from '@bemoje/fn/toError'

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

### no-code-names-in-comments

Disallows a comment that names code, a file or an IP address.

**Incorrect:**

```ts
// Sorted as `getKeys` does, see src/keys.ts
/** Used by LruMap, up to MAX_AGE. */
/** The options of {@link read}. */
```

**Correct:**

```ts
// Sorted, as a reader looks a name up
/** The newest first: `limit` counts from there. */
export function newest(limit: number) {}
```

- What is in backticks is read as code: a name alone, joined by `.` or called is a name of code (`getKeys`, `a.b`, `read(path)`). So is a pattern of names (`hash*`). Outside backticks a word is one by its shape: `getKeys`, `LruMap`, `DOMTable`, `MAX_AGE`, `name()`, `a.b`. What has no shape of its own passes: a plain word outside backticks, and one after a dot (`.length`), which reads as a file extension.
- A path is one that starts with a dot, ends with a slash or a file name, or has a folder like `src` in it. A path from outside the project passes: `/etc/hosts`, `~/.ssh`, `node_modules/x`, a package name. So does a pattern that names nothing: `*.test.ts`.
- Options: `allow`, the names that pass, each a whole word; `folders`, the folders at the root of the project; and `scope`, the npm scope of its packages. With `{ folders: ['web', '.out'], scope: '@acme' }`, `web/app` and `.out` are paths of the project, and so is `@acme/core/parse`, a subpath that names a file. `web` alone may be a word, and `@acme/core` is a package: both pass.
- Allowed in backticks: a parameter or type parameter of the declaration the comment is on, and any other literal, expression or command, such as `'a'`, `$HOME`, `(none)` or `Q<n>`. A command of one word reads as a name: the option `allow` takes it.
- Allowed anywhere: a keyword, a built-in of ECMAScript, TypeScript or node and its members (`Map`, `Record`, `process.argv`), an error or a signal of the system (`ENOENT`, `SIGINT`), and a web address. Not a method by its name alone (`toSorted`), which a project may have too, nor a member of `this`.
- Allowed as a link: `@see {@link example}` ([example-link](#example-link)).
- Not looked at: an `@example`, a `// @reads` line, and a directive of ESLint or TypeScript but for the reason it gives.
- Option `allow` (default `[]`): names that no rename in the project makes false. Each is a whole name, case included: `package.json` does not allow `libs/fs/package.json`. A called name is listed without its brackets.

### no-index-imports

Requires a name imported from a workspace package to come from the subpath of the file that exports it, not from the package's index. The index loads every file of the package; the subpath loads one, so tests load fewer modules and a watch session reruns fewer tests. Auto-fixable.

**Incorrect:**

```ts
import { filter } from '@bemoje/iter'
import type { ObjectValue } from '@bemoje/types'
```

**Correct:**

```ts
import { filter } from '@bemoje/iter/filter'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
```

- Only an import of a package name with no subpath (`pkg`, `@scope/pkg`) is looked at, and only when the package is a workspace: the one that node finds in a `node_modules` folder from the linted file is a link whose real path is not inside a `node_modules` folder. An installed package, and a workspace that imports itself, are left alone.
- The subpaths are the `exports` of the package's `package.json` whose value is a string and whose key has no `*`. The rule follows each name from the index (`exports['.']`) through its re-exports (`export * from './x'`, `export { a as b } from './x'`) and takes the deepest file on the way that has a subpath and exports the name by the same name. A file that is not a subpath itself may be reached through a folder index that is one: a name declared in `src/lib/helpers/findCommand.ts` moves to the subpath `./helpers` of `src/lib/helpers/index.ts`.
- A name that is declared in the index, renamed on the way, or a default export further down stays on the index, and so do default and namespace imports.
- When every name of a declaration moves to the same subpath, only the module path changes. Otherwise the declaration is split into one declaration per name, each from where it goes. A declaration with a comment inside is reported and not fixed, so the comment is not lost.
- What the rule found for a package is kept until a file it read for it changes, so an editor sees new exports.
- `export ... from 'pkg'`, `import('pkg')` and `require('pkg')` are not looked at.

### no-self-imports

Requires a file to import the files of its own package by a relative path, not by the package's name or a subpath of it. Auto-fixable where the package's `exports` name the file.

**Incorrect** (in `@bemoje/iter`):

```ts
import { filter } from '@bemoje/iter'
import { map } from '@bemoje/iter/map'
```

**Correct:**

```ts
import { filter } from './filter'
import { map } from './map'
```

- The package is the nearest `package.json` above the file that has a name; one that is not JSON leaves the file's package unknown. `import`, `export ... from`, `import()`, `require()` and `import x = require()` of a string are looked at.
- The fix points at the file of the subpath in `exports`; for the package name, at the one subpath that exports every imported name (as `no-index-imports` finds it), or else the index (`exports['.']`, or `exports` that are one path). Without such a file, or when it is not there (`exports` of a build, `./dist/...`), the import is reported and not fixed.

### no-template-disable

Disallows the directives of ESLint in the markup of a `.vue` file, but for an `eslint-disable-next-line` that names its rules. No directive in the markup turns this rule off.

```vue
<template>
  <!-- eslint-disable -->
  <!-- eslint-disable-next-line vue/no-v-html -- the only one allowed -->
</template>
```

### no-unchecked-fs-writes

Requires the path of every call that writes or removes through `fs`, `fs/promises` (with `node:` or not) or `fs-extra` to come straight from a function of yours that checks it, as one that refuses a path outside a folder or behind a link. Not auto-fixable.

```js
{ rules: { 'bemoje/no-unchecked-fs-writes': ['error', { write: ['resolveWritable'], remove: ['resolveRemovable'] }] } }
```

**Incorrect:**

```ts
import fs from 'fs-extra'

await fs.remove(dirpath)
await fs.writeFile(path.join(resolveWritable(root, 'dist'), name), text)
dirpaths.map(fs.remove)
```

**Correct:**

```ts
import fs from 'fs-extra'

await fs.remove(resolveRemovable(root, dirpath))
const filepath = resolveWritable(root, path.join('dist', name))
await fs.writeFile(filepath, text)
```

- Options: `write`, the functions that give a path to write, and `remove`, those that give one to remove, move or empty, which may be written too. With neither, only a path of `mkdtemp` passes: that folder is new.
- The path is the call of the function itself, or a `const` declared above with that call. One made from it, as with `path.join`, is checked again.
- A function of fs is known by its import, whatever the file calls it: a `remove` or `copy` of anything else is not looked at. One that is handed on without a call is reported.
- `open` is reported unless its flags are left out or `'r'`.
- Not followed: `require()`, `import()`, a member of a computed name (`fs[name]`), and a file handle.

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

### tsdoc-only-on-exports

Allows a block comment only as the TSDoc of an exported declaration or of a part of one.

**Incorrect:**

```ts
/** The top of a file. */

/* No TSDoc. */
export const a = 1

/** Not exported. */
function helper() {
  /** Inside a body. */
}
```

**Correct:**

```ts
/** What a user reads. */
export type Options = {
  /** A member, at any depth. */
  limit: number
}

// Why it is so
function helper() {}
```

- A part is a member, a property of an object, a parameter, a type parameter, or a member of a union or an enum. A `private` or `#` member is none, a `protected` one is.
- `export { a }` further down exports `a` too.
- The members of what the file declares without `export` are parts where an export takes, returns, extends or holds it: those of `Options` in `export function f(options: Options) {}`, those of `paths` in `export default { paths }`. The TSDoc on `Options` or `paths` itself is not.
- In a `.vue` file the component is the export: its parts are the members of what `defineProps`, `defineEmits`, `defineModel`, `defineSlots` and `defineExpose` take, also through a type of the same file.

### tsdoc-tags

Allows only the tags of the option `allow` in a TSDoc (default `default`, `deprecated`, `remarks`, `returns`, `see`, `template`, `throws`), none with a type. The option `refuse` says for a tag why it is refused, in place of the list.

```js
{ rules: { 'bemoje/tsdoc-tags': ['warn', { refuse: { param: 'Write the TSDoc on the parameter.' } }] } }
```

### unique-export-names

Requires each of the files that the globs of the option `files` name to have a name that no other of them has in another folder. Where a file exports the name it has (`src/foo.ts` exports `foo`), two files of the same name are two exports of the same name. Not auto-fixable.

```js
{
  files: ['libs/*/src/*.ts', 'libs/*/src/types/*.ts'],
  rules: { 'bemoje/unique-export-names': ['error', { files: ['libs/*/src/*.ts', 'libs/*/src/types/*.ts'] }] },
}
```

With `libs/iter/src/filter.ts` and `libs/object/src/filter.ts`, both are reported: `"filter" is also exported by libs/object/src/filter.ts. A name is exported by one file only: rename one of them.`

- The globs are from ESLint's cwd. A glob that starts with `!` leaves files out. With no globs, the default, the rule does nothing.
- The name of a file is its base name without the extension, and case counts: `Timer` and `timer` are two names. Two files of one lib count too (`src/Foo.ts` and `src/types/Foo.ts`).
- An `index` file and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted.
- A file is reported once: on the export that has its name, else on its first token. Every other file of its name is listed.
- The rule reads file names only, never the other files. It lists the files once for a lint run, with Node's `fs.globSync` (Node 22.14 or newer), and again when the listing is older than five seconds, so an editor sees a file that was added or renamed.
