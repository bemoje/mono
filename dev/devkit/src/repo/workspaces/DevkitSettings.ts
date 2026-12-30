import type { AppBuildOptions } from './AppBuildOptions'
import type { LibPlatform } from './LibPlatform'

/**
 * The field of a workspace's package.json for devkit: its settings, which are not published (the published package.json
 * leaves the field out). What is read from disk is checked when it is read, against the keys of this type.
 */
export type DevkitSettings = {
  /** Where a lib runs. */
  platform?: LibPlatform
  /** How an app is built, each setting only where it is set. */
  build?: Partial<AppBuildOptions>
}
