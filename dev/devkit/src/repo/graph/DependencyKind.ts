/**
 * What a dependency points at, seen from the module that imports it.
 * - `local`: a file in the same workspace
 * - `workspace`: a file in another workspace of the repo
 * - `external`: a package in node_modules
 * - `builtin`: a node built-in module
 * - `unresolved`: could not be resolved to a file
 */
export type DependencyKind = 'local' | 'workspace' | 'external' | 'builtin' | 'unresolved'
