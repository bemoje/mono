/**
 * A dependency that is not raised to a version at or past a bound, and why. The report of outdated dependencies lists
 * it as held, and `yarn constraints` fails when a workspace declares a range that starts at or past the bound.
 */
export type DependencyHold = {
  /** The lowest version that is not allowed, as a version (`25`, `25.1.0`). */
  readonly below: string
  readonly why: string
}
