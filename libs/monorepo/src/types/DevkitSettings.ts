import type { AppBuildOptions } from './AppBuildOptions'
import type { LibPlatform } from './LibPlatform'

/**
 * The `devkit` field of a workspace's package.json: the settings of devkit, which are not published
 * (`getPackageJsonPublishedFields` leaves the field out). What is read from disk is checked when it is read:
 * `Workspace.platform` checks `platform` and `Workspace.buildOptions` checks the field's keys and `build`, against the keys of
 * this type.
 */
export type DevkitSettings = {
  /** Where a lib runs (`Workspace.platform`). */
  platform?: LibPlatform
  /** How an app is built (`Workspace.buildOptions`), each setting only where it is set. */
  build?: Partial<AppBuildOptions>
}
