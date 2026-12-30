import type { DevkitSettings } from './DevkitSettings'
import type { Merge } from 'type-fest'
import type { PackageJson } from 'type-fest'

/**
 * The package.json of a workspace: a package.json, as type-fest types one, with the settings of devkit in a field of
 * its own.
 */
export type WorkspacePackageJson = Merge<PackageJson, { devkit?: DevkitSettings }>
