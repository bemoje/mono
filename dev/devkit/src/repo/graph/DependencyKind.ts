/**
 * What a dependency points at, seen from the module that imports it: a file in the same workspace, a file in another
 * workspace of the repo, a package in node_modules, a node built-in module, or nothing that could be resolved to a
 * file.
 */
export type DependencyKind = 'local' | 'workspace' | 'external' | 'builtin' | 'unresolved'
