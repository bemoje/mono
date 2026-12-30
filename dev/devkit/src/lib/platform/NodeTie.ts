/**
 * A reason why a lib cannot be declared `'neutral'`: something that ties it to node. A file is named by its path from the
 * repo root, and only a published source file of the lib counts (not its tests, example files, benchmarks etc.).
 *
 * - `'builtin'`: a file of the lib imports a node built-in. A type-only import counts too: the lib's declaration file
 *   then needs node's types.
 * - `'package'`: a file of the lib imports (not as a type) a package from which a node built-in is reached, as a browser
 *   bundler resolves it. The chain is the files down to the built-in: the lib's file, then the files of packages by
 *   their path in the installed packages, then the built-in, e.g. the lib's file, a built file of the upath package, then the path module.
 * - `'typecheck'`: a file of the lib does not typecheck without node's types. The line number starts at 1.
 * - `'node-types'`: node's types are loaded when the lib is typechecked, so its typecheck without them cannot be trusted.
 *   The referrers are the packages and the files of the repo that reference them; empty when none could be named.
 * - `'lib'`: a file of the lib imports (also as a type) from another lib that is tied to node. A lib is tied as a whole:
 *   it does not say which of its files run anywhere, so none is promised to.
 */
export type NodeTie =
  | { kind: 'builtin'; file: string; builtin: string; typeOnly: boolean }
  | { kind: 'package'; file: string; package: string; builtin: string; chain: string[] }
  | { kind: 'typecheck'; file: string; line: number; message: string }
  | { kind: 'node-types'; referrers: string[] }
  | { kind: 'lib'; file: string; lib: string }
