/**
 * A module that a file imports, re-exports or loads, as TypeScript's parser reads it (`getFileImports`): an `import`
 * declaration, an `export ... from` declaration, an `import()` call or a `require()` whose module is a string.
 */
export interface FileImport {
  /** The path of the file that it is in, as it was given. */
  filepath: string
  /**
   * How the module is brought in: an `import` declaration, an `export ... from` declaration, an `import()` call, or
   * `require()` (a call, or `import x = require()`).
   */
  kind: 'import' | 'export' | 'dynamic' | 'require'
  /** The module specifier, as the string means it. */
  specifier: string
  /**
   * What the specifier names: a module of node, a package, a path from the file (it starts with `./` or `../`), or a
   * path from a root.
   */
  specifierType: 'builtin' | 'package' | 'relative' | 'absolute'
  /** Where the specifier starts in the file: the first character between its quotes. */
  specifierStart: number
  /** Where the specifier ends in the file: the position of its closing quote. */
  specifierEnd: number
  /** The name of a default import (`import x from`). */
  defaultName: string | undefined
  /** The name of the namespace: `import * as x from`, `export * as x from` and `import x = require()`. */
  namespaceName: string | undefined
  /**
   * The names in braces, in order. `name` is the name in this file, or for `export { a as b } from` the name it is
   * exported as, and `propertyName` the name in the module when it is aliased. A name is type-only when it has the
   * `type` keyword or the whole statement has.
   */
  named: { name: string; propertyName: string | undefined; isTypeOnly: boolean }[]
  /** Whether the statement has the `type` keyword: `import type`, `export type` or `import type x = require()`. */
  isTypeOnly: boolean
  /** The statement (or the call) exactly as it is written in the file. */
  code: string
  /** Where the statement starts in the file, after the comments and whitespace before it. */
  start: number
  /** Where the statement ends in the file. */
  end: number
}
