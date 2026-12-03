import type { DependencyKind } from './DependencyKind'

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
