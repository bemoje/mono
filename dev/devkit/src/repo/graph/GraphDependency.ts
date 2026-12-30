import type { DependencyKind } from './DependencyKind'

/**
 * A single import (or re-export, require etc.) of one module by another.
 */
export interface GraphDependency {
  /**
   * The module specifier as written in the code: a relative path or the name of a package.
   * A node built-in is given without its 'node:' prefix.
   */
  specifier: string
  /** The resolved file path relative to the repo root. For builtin and unresolved dependencies: the specifier. */
  resolved: string
  /** What the dependency points at. */
  kind: DependencyKind
  /**
   * The name of what is depended on: the package name of an external dependency or of another workspace, and the module
   * name without 'node:' prefix of a built-in. Undefined for the others.
   */
  name?: string
  /** Whether it is imported with the `type` keyword only. */
  typeOnly: boolean
}
