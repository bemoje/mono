# @bemoje/eslint

Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.

Private: the repo's [`eslint.config.ts`](/eslint.config.ts) registers `bemojePlugin` from here.

## Usage

Register `bemojePlugin` under the name `bemoje`: a rule's full name, for an `eslint-disable` comment, is `bemoje/<rule>`.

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

### What a rule needs first

| Rule                              | What it needs first                                                        |
| --------------------------------- | -------------------------------------------------------------------------- |
| `split-imports`                   | It contradicts ESLint's `no-duplicate-imports` and `import/no-duplicates`. |
| `no-index-imports`                | It does nothing without workspace packages whose `exports` list subpaths.  |
| `one-named-export`                | A choice of files: set `files` on the config entry.                        |
| `unique-export-names`             | The option `files` (globs), and Node 22.14 or newer.                       |
| `no-template-disable`             | `vue-eslint-parser`, for `.vue` files.                                     |
| `no-unchecked-fs-writes`          | The options: your functions that check a path.                             |
| `no-unresolved-names-in-comments` | The options: names from outside, and the project's own names and commands. |
| `describe-by-name`                | Type information: a TypeScript program for the tests.                      |
| `example-link`                    | Example files in a directory beside the source.                            |

### The rules about comments

They hold [what a comment may say](/README.md#tsdoc). None of them is auto-fixable. They are made to be on together, as warnings. This repository makes `no-unresolved-names-in-comments` and `max-tsdoc-example-lines` errors. A comment names code only as the lint can resolve it: in backticks or as a `{@link Name}`, a parameter, a member of the same class or type, or what the file declares or imports. An example of up to five lines is a fenced code block in the TSDoc. One that is longer, or that must run, is a file. In TSDoc and READMEs leave out facts, not words: every sentence has a subject and a verb, and the first says what the thing is for. No rule sees that.

```js
{
  plugins: { bemoje: bemojePlugin },
  rules: {
    'bemoje/tsdoc-only-on-exports': 'warn',
    'bemoje/tsdoc-tags': 'warn',
    'bemoje/no-unresolved-names-in-comments': ['warn', { allow: ['TypeScript', 'node_modules', 'package.json'] }],
    'bemoje/max-comment-line-length': 'warn',
    'bemoje/max-tsdoc-example-lines': 'warn',
    'bemoje/no-banner-comments': 'warn',
    'bemoje/no-template-disable': 'warn',
    'bemoje/example-link': 'warn',
  },
}
```

Each reports a comment once, at its first line, so one `eslint-disable-next-line` above it covers the whole comment. Line comments that follow each other are one comment.

## Rules

### boolean-option-off-by-default

Requires a boolean of an options object to be off when left out, so that leaving it out switches nothing on. Not auto-fixable.

**Incorrect:**

```ts
interface WalkOptions {
  recursive: boolean
}
function walk({ follow = true }: { follow?: boolean }) {}
```

**Correct:**

```ts
interface WalkOptions {
  isRecursive?: boolean
}
function walk({ isLinkSkipped }: { isLinkSkipped?: boolean }) {}
```

- A member typed `boolean` must be optional in an interface or type alias whose name ends with `Options` or `Settings`. An object type nested in a member, or written on a parameter, is not looked at.
- A default of `true` fails in any object pattern, as of a parameter or of `const { follow = true } = options`. One given another way, as `follow ?? true`, is not seen.

### describe-by-name

Requires the title of a suite that is the name of an imported function or class to be its `name`, so that renaming it renames the suite. Auto-fixable. It needs type information.

**Incorrect:**

```ts
import { filter } from '../src/filter'

describe('filter', () => {})
```

**Correct:**

```ts
import { filter } from '../src/filter'

describe(filter.name, () => {})
```

- A function or class as it is declared has a name to read, and so does a `const` that is a function expression or an arrow function. Any other value may have another `name`, as what a call makes: its title stays a string. So does that of a class with a static `name` of its own, and of what is imported as a type.
- The title is compared with the `name` the function has, whatever the file calls it: `import { filter as sieve }` makes `describe('filter')` into `describe(sieve.name)`.
- A suite of `describe.skip`, `describe.skipIf(x)` and the like is looked at too.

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
- Options `source` (default `'src'`), `examples` (`'examples'`) and `prefix` (`'example'`): the names of the two directories, and what stands before the extension of an example file.
- The rule reads only the file it lints: that an example is linked by no file is not seen.

### helper-below-caller

Requires a helper of a file to stand below the code that calls it, so the file reads from the top down. Auto-fixable.

**Incorrect:**

```ts
function sum(values: number[]) {}

export function average(values: number[]) {
  return sum(values) / values.length
}
```

**Correct:**

```ts
export function average(values: number[]) {
  return sum(values) / values.length
}

function sum(values: number[]) {}
```

- A helper is a function declaration at the top of the file that is not exported. A `const` that holds a function is not looked at: moving one can break the file as it loads.
- It is reported when it stands above every function and class of the file that uses it. A `const` that holds one counts, and so does a function inside a `const`, as those of a store (`const useStore = defineStore(() => { ... })`) or of a table of handlers. One caller above it is enough. A use as a type (`typeof helper`) is none.
- A helper that any other statement of the file uses is left alone: a constant made by a call of it (`const TABLE = make()`), `export default`, `export { helper }`, or a call with a function in it, as a test suite. So is one that nothing uses.
- The fix writes the file in its new order at once: a helper after its first caller, in the order the callers use them, with the comment right above it and its overloads; a `#!` line and a directive for the file stay where they are. A file with a comment that belongs to no statement among those that move, and a helper that would have to cross from one script of a `.vue` file to the other, are reported and not fixed.

### max-comment-line-length

Limits the length of a line that a `//` comment stands on, code included, to the option `max` (default `80`). A directive has no limit, nor has a line with a web address that does not fit on a line of its own. A block comment is not looked at.

```js
{ rules: { 'bemoje/max-comment-line-length': ['warn', { max: 100 }] } }
```

### max-tsdoc-example-lines

Limits the length of a fenced code block in a TSDoc to the option `max` (default `5`), the fences not counted. A block in an `@example` counts too. A longer example is a file that can be run, linked as [`example-link`](#example-link) says.

```js
{ rules: { 'bemoje/max-tsdoc-example-lines': ['error', { max: 3 }] } }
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

### no-data-interface

Refuses an `interface` for the shape of data: one with no member that is a method, a call or construct signature, or typed as a function. Auto-fixable.

**Incorrect:**

```ts
interface User {
  name: string
}
```

**Correct:**

```ts
type User = {
  name: string
}

interface Store {
  save: (user: User) => void
}
```

- An interface that a class of the same file implements, or that is merged with a class, is left alone. The rule reads only the file it lints, so where a class elsewhere implements one that has no method, say so in an `eslint-disable` comment.
- One in `declare global` or `declare module` is left alone: it adds to a declaration from elsewhere, which no `type` can.
- A property typed by the name of a function type is not seen as one.
- One that extends another, is declared twice, is in a namespace, names `this`, or is a default export is reported and not fixed. `interface A extends B` is `type A = B & { ... }`.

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

- Only an import of a package name with no subpath (`pkg`, `@scope/pkg`) is looked at, and only when the package is a workspace: the one that node finds in a `node_modules` directory from the linted file is a link whose real path is not inside a `node_modules` directory. An installed package, and a workspace that imports itself, are left alone.
- The subpaths are the `exports` of the package's `package.json` whose value is a string and whose key has no `*`. The rule follows each name from the index (`exports['.']`) through its re-exports (`export * from './x'`, `export { a as b } from './x'`) and takes the deepest file on the way that has a subpath and exports the name by the same name. A file that is not a subpath itself may be reached through a directory index that is one: a name declared in `src/lib/helpers/findCommand.ts` moves to the subpath `./helpers` of `src/lib/helpers/index.ts`.
- A name that is declared in the index, renamed on the way, or a default export further down stays on the index, and so do default and namespace imports.
- When every name of a declaration moves to the same subpath, only the module path changes. Otherwise the declaration is split into one declaration per name, each from where it goes. A declaration with a comment inside is reported and not fixed, so the comment is not lost.
- What the rule found for a package is kept until a file it read for it changes, so an editor sees new exports.
- `export ... from 'pkg'`, `import('pkg')` and `require('pkg')` are not looked at.

### no-positional-boolean

Refuses a boolean parameter beside others, which a call gives as a bare `true` or `false`: one typed `boolean`, or with `true` or `false` as its default. Not auto-fixable.

**Incorrect:**

```ts
function print(paths: string[], json: boolean) {}
print(paths, true)
```

**Correct:**

```ts
function print(paths: string[], { json }: { json: boolean }) {}
print(paths, { json: true })
```

- Where the boolean picks between two bodies, make two functions instead.
- The only parameter of a function passes, as `setVisible(true)` reads, and so does a value that may be a boolean or something else (`string | boolean`).
- A callback whose type comes from where it is given needs no type on its parameters, and passes without one.
- A method marked `override` passes: the class above decides its parameters. A function type, an overload and a `declare`, which have no body, are not looked at.

### no-removal-without-waiting

Refuses a call of `fs`, `fs/promises` (with `node:` or not) or `fs-extra` that removes a directory, or what is in it, without waiting for a process that holds something of it, as a child process of Windows does for a moment after it ran. `removeWhenFree` of `@bemoje/fs` waits. This repository has it on for the tests. Not auto-fixable.

**Incorrect:**

```ts
import fs from 'fs-extra'

fs.rmSync(dirpath, { recursive: true, force: true })
await fs.promises.rm(dirpath, options)
fs.removeSync(dirpath)
fs.emptyDirSync(dirpath)
fs.rmdirSync(dirpath)
```

**Correct:**

```ts
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

await removeWhenFree(dirpath)
fs.mkdirSync(dirpath) // where it was to be emptied
fs.rmSync(filepath, { force: true })
```

- `rm` and `rmSync` are reported when their options may be recursive: written with `recursive` other than `false`, or not written out. Without it they remove a file only.
- `rmdir` and `rmdirSync` are always reported, and so are `emptyDir` and `emptyDirSync` of `fs-extra`, also by their lower case names.
- `remove` and `removeSync` of `fs-extra` are always reported: they take a directory as they take a file, and which the path is cannot be seen.
- A removal that a test is about, as one that makes the state it tests, is held too: `removeWhenFree` makes the same state.
- A function of fs is known by its import, whatever the file calls it. One that is handed on without a call is not seen.
- Not followed: `require()`, `import()` and a member of a computed name (`fs[name]`).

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

### no-test-without-assertion

Refuses an `it` or `test` that asserts nothing. Not auto-fixable.

```js
{ rules: { 'bemoje/no-test-without-assertion': ['error', { assertions: ['expect*', 'assert*', 'waitFor'] }] } }
```

**Incorrect:**

```ts
it('should accept a name', () => {
  validate('name')
})
```

**Correct:**

```ts
it('should accept a name', () => {
  expect(() => validate('name')).not.toThrow()
})
```

- Option `assertions` (default `['expect*', 'assert*']`): the names of the calls that assert, where a `*` at the end stands for any rest. A call counts by its name, also as a member (`vi.waitFor()`), and so does a call on an object of such a name (`assert.equal()`).
- A function of the same file that the test calls or passes on is followed, at any depth. One of another file is not: name it in `assertions`.
- A test whose function is not in the file, as one that is imported, and an `it.todo` pass.

### no-unchecked-fs-writes

Requires the path of every call that writes or removes through `fs`, `fs/promises` (with `node:` or not) or `fs-extra` to come straight from a function of yours that checks it, as one that refuses a path outside a directory or behind a link. Not auto-fixable.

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

- Options: `write`, the functions that give a path to write, and `remove`, those that give one to remove, move or empty, which may be written too. With neither, only a path of `mkdtemp` passes: that directory is new.
- The path is the call of the function itself, or a `const` declared above with that call. One made from it, as with `path.join`, is checked again.
- A function of fs is known by its import, whatever the file calls it: a `remove` or `copy` of anything else is not looked at. One that is handed on without a call is reported.
- `open` is reported unless its flags are left out or `'r'`.
- Not followed: `require()`, `import()`, a member of a computed name (`fs[name]`), and a file handle.

### no-unresolved-names-in-comments

Disallows a comment that names code the lint cannot resolve, a file, an IP address, or a command or package of the project. A rename that would leave a comment false then fails the lint.

**Incorrect:**

```ts
// Sorted as `getKeys` does, see src/keys.ts
/** Used by LruMap, up to MAX_AGE. */
/** The options of {@link read}, which this file does not import. */
```

**Correct:**

```ts
import type { Options } from './Options'

/** The newest first: `limit` counts from there. {@link Options} says what is left out. */
export function newest(limit: number) {}

export class Store {
  /** Opens the file. Call `close()` when it is no longer read. */
  open() {}
  close() {}
}
```

- **What resolves**, in backticks or as a `{@link Name}` (also `{@link Name | text}` and `@see Name`):
  - a parameter or type parameter of the declaration the comment is on, also one of a function that it takes;
  - a member of the class, interface, type or enum around the comment or right below it, as `close`, `close()`, `#count` or `this.close`;
  - what the file declares or imports, as it is seen from where the comment stands;
  - a member of a class, interface, type or enum that the file declares, as `Store.close` or `{@link Store.close}`.
- **What does not**: a member of what the file imports, one that is inherited, and a property of an object, as the rule reads only the file it lints and no types. Link to the import, and say the member in words. In a call or a type with brackets every name has to resolve, also in the brackets: `read(path)`, `Promise<Options>`, `Options[]`.
- **A name that only a comment uses** is imported with `import type`, also when it is a function or a constant. The rule marks such an import as used, so that `no-unused-vars` passes, and nothing is imported at run time. An import of a value is not marked. A built declaration file leaves such an import out. Where the same file declares the name, as it does for the exports of one lib, the link still works. Elsewhere, as for a type of another package, an editor shows it as plain text.
- What is in backticks is read as code: a name alone, joined by `.` or called is a name of code (`getKeys`, `a.b`, `read(path)`). So is a pattern of names (`hash*`). Outside backticks a word is one by its shape: `getKeys`, `LruMap`, `DOMTable`, `MAX_AGE`, `name()`, `a.b`. What has no shape of its own passes: a plain word outside backticks, and one after a dot (`.length`), which reads as a file extension.
- A path is one that starts with a dot, ends with a slash or a file name, or has a directory like `src` in it. A path from outside the project passes: `/etc/hosts`, `~/.ssh`, `node_modules/x`, the name of a package from outside. So does a pattern that names nothing: `*.test.ts`.
- Options: `allow`, the names that pass, each a whole word; `directories`, the directories at the root of the project; `scope`, the npm scope of its packages; and `commands`, the first words of a command of the project, as `yarn test`. With `{ directories: ['web', '.out'], scope: '@acme', commands: ['yarn test'] }`, `web/app` and `.out` are paths of the project, the package `@acme/core` and its subpaths are refused, and so is `yarn test --watch` in backticks. `web` alone may be a word: it passes.
- Allowed in backticks: a literal, expression or command, such as `'a'`, `$HOME`, `(none)`, `Q<n>` or a command that the option `commands` does not list. A command of one word reads as a name: the option `allow` takes it. A name inside an expression, as `a + b` or `rows[0]`, is not looked at, so a rename can leave it false.
- Allowed anywhere: a keyword, a built-in of ECMAScript, TypeScript or node and its members (`Map`, `Record`, `process.argv`), an error or a signal of the system (`ENOENT`, `SIGINT`), and a web address. A method by its name alone (`toSorted`) is not allowed: a project may have one too.
- Allowed as a link: `@see {@link example}` ([example-link](#example-link)).
- Not looked at: a fenced code block, an `@example`, a `// @reads` line, and a directive of ESLint or TypeScript but for the reason it gives.
- Option `allow` (default `[]`): names that no rename in the project makes false. Each is a whole name, case included: `package.json` does not allow `libs/fs/package.json`. A called name is listed without its brackets.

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

### readonly-table

Requires a constant table of a file to be one that cannot be changed: a `const` at the top of the file, named in capitals, that is an array or object literal. Not auto-fixable, as `as const` can break the typecheck.

**Incorrect:**

```ts
const LEVELS = ['error', 'warn']
const WIDTHS: Record<string, number> = { name: 20 }
```

**Correct:**

```ts
const LEVELS = ['error', 'warn'] as const
const WIDTHS: Readonly<Record<string, number>> = { name: 20 }
```

- `as const` (also before `satisfies`) passes, and so does a type that is `readonly`, `Readonly<>`, `ReadonlyArray<>`, `ReadonlyMap<>` or `ReadonlySet<>`. A written type decides what the table is, whatever its value says.
- A type of another name that is readonly itself is not seen as one: write `Readonly<>` around it.

### split-imports

Requires an import declaration for each imported name. Auto-fixable.

**Incorrect:**

```ts
import path, { join, type ParsedPath } from 'node:path'
```

**Correct:**

```ts
import path from 'node:path'
import { join } from 'node:path'
import type { ParsedPath } from 'node:path'
```

- A default, a namespace and a named import each count as a name. A name is imported with `import type` when it or its declaration has `type`.
- A declaration with a comment inside is reported and not fixed, so the comment is not lost.
- `export { a, b } from` is not looked at.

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

### typed-default-parameter

Requires a written type on a parameter with a default of what a file exports: a function, or a public method or the constructor of an exported class. Auto-fixable where the default is a boolean, number, string or template.

**Incorrect:**

```ts
export function round(value: number, precision = 2) {}
```

**Correct:**

```ts
export function round(value: number, precision: number = 2) {}
```

- A function whose type is written where it is kept, as `const f: Handler = (a = 1) => a`, is left alone, and so are the methods of an object.
- It holds what `@typescript-eslint/explicit-module-boundary-types` passes, a parameter that takes its type from its default.

### unique-export-names

Requires each of the files that the globs of the option `files` name to have a name that no other of them has in another directory. Where a file exports the name it has (`src/foo.ts` exports `foo`), two files of the same name are two exports of the same name. Not auto-fixable.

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
