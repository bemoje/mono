import type { OutdatedDependency } from './OutdatedDependency'

/** What `getOutdatedDependencies` gives: the packages, by name, and the age gate their versions were chosen by. */
export type OutdatedDependencies = {
  /** No version younger than this many minutes is given: the package manager would not install it. */
  readonly ageGateMinutes: number
  readonly dependencies: readonly OutdatedDependency[]
}
