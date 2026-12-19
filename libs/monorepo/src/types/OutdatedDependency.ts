/**
 * A package that the workspaces depend on, the root included, with a newer version than the one installed. Each
 * version is one the age gate of the package manager lets it install.
 */
export type OutdatedDependency = {
  readonly name: string
  /** The lowest version installed; undefined when it is not installed. */
  readonly installed: string | undefined
  /** The newest version within the ranges. */
  readonly wanted: string
  /** The newest version. */
  readonly latest: string
  /** How many workspaces depend on it. */
  readonly dependents: number
  /** Whether a published workspace lists it under `dependencies`: a user of that package installs it. */
  readonly isPublishedDependency: boolean
  /** Whether a newer version is within the range: raising it changes only the lock file. */
  readonly isInRange: boolean
  /** Whether a newer version is beyond the range: raising it rewrites a package.json. */
  readonly isBeyondRange: boolean
}
