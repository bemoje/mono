import type { Workspace } from '../workspace/Workspace'

/**
 * What a dependency points at, seen from the module that imports it.
 * - `local`: a file in the same workspace
 * - `workspace`: a file in another workspace of the repo
 * - `external`: a package in node_modules
 * - `builtin`: a node built-in module
 * - `unresolved`: could not be resolved to a file
 */
export type DependencyKind = 'local' | 'workspace' | 'external' | 'builtin' | 'unresolved'

/**
 * A single import (or re-export, require etc.) of one module by another.
 */
export interface GraphDependency {
  /**
   * The module specifier as written in the code, e.g. './foo' or 'es-toolkit/array'.
   * A node built-in is given without its 'node:' prefix.
   */
  specifier: string
  /** The resolved file path relative to the repo root. For builtin and unresolved dependencies: the specifier. */
  resolved: string
  /** What the dependency points at. */
  kind: DependencyKind
  /**
   * The name of what is depended on: the package name for `external`, the workspace's package name for
   * `workspace` and the module name without 'node:' prefix for `builtin`. Undefined for `local` and `unresolved`.
   */
  name?: string
  /** Whether it is imported with the `type` keyword only. */
  typeOnly: boolean
  /** Whether the dependency is part of a circular chain of dependencies. */
  circular: boolean
}

/**
 * A file of the repo in the dependency graph.
 */
export interface GraphModule {
  /** The file path relative to the repo root, with forward slashes. */
  path: string
  /** The workspace the file belongs to, if any. */
  workspace?: Workspace
  /** Everything the file imports. */
  dependencies: GraphDependency[]
}

/**
 * The files of the repo and what they import. Created by `createDependencyGraph`.
 */
export interface DependencyGraph {
  /** Absolute path of the repo root, with forward slashes. */
  root: string
  /** The workspaces of the repo. */
  workspaces: Workspace[]
  /**
   * The files of the repo that were analyzed, by their path relative to the repo root. With `followPackages`, the
   * files of the packages in node_modules too.
   */
  modules: Map<string, GraphModule>
}
