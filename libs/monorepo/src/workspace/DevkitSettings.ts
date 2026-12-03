import type { AppBuildOptions } from '../build/getAppBuildOptions'
import type { LibPlatform } from '../platform/LibPlatform'

/**
 * The `devkit` field of a workspace's package.json: the settings of devkit, which are not published
 * (`getPackageJsonPublishedFields` leaves the field out). What is read from disk is checked when it is read:
 * `getLibPlatform` checks `platform` and `getAppBuildOptions` checks the field's keys and `build`, against the keys of
 * this type.
 */
export type DevkitSettings = {
  /** Where a lib runs (`getLibPlatform`). */
  platform?: LibPlatform
  /** How an app is built (`getAppBuildOptions`), each setting only where it is set. */
  build?: Partial<AppBuildOptions>
}
