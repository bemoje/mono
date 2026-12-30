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
  /** Whether a published workspace lists it as a runtime dependency: a user of that package installs it. */
  readonly isPublishedDependency: boolean
  /** Whether a newer version that is not held is within the range: raising it changes only the lock file. */
  readonly isInRange: boolean
  /** Whether a newer version that is not held is beyond the range: raising it rewrites a package.json. */
  readonly isBeyondRange: boolean
  /**
   * When the newest version is held, the highest version beyond the range that is not: what to raise to. Undefined when
   * the newest is offered, or when no version beyond the range is.
   */
  readonly highestAllowed: string | undefined
  /**
   * Why a newer version is not offered: a hold of the repo config, the patch that pins the package, or the installed
   * packages whose peer range the version is not in. Undefined when every newer version is offered.
   */
  readonly held: string | undefined
}
