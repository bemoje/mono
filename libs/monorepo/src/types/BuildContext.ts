import type { PackageJson } from '@bemoje/types/PackageJson'

/** What every build of a run reads alike, read once for the run. */
export interface BuildContext {
  rootPackageJson: PackageJson
  /** What every build reads besides the workspaces (`getBuildSharedInputs`). */
  sharedInputs: string[]
  /** Build no matter what: not when private, but when dist is current or the version is on npm. */
  force: boolean
}
