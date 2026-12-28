import type { DevkitSettings } from './DevkitSettings'
import type { Merge } from 'type-fest'
import type { PackageJson } from 'type-fest'

/**
 * The package.json of a workspace: a package.json (`PackageJson` of type-fest) with the settings of devkit in its
 * `devkit` field (`DevkitSettings`).
 */
export type WorkspacePackageJson = Merge<PackageJson, { devkit?: DevkitSettings }>
