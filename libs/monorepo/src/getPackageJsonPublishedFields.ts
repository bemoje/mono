import repo from '../../../repo.config.ts'
import type { PackageJson } from '@bemoje/types/PackageJson'
import type { WorkspaceKind } from './types/WorkspaceKind'

// The fields of a lib's package.json that its published package.json is written from
const LIB_FIELDS = [
  'name',
  'version',
  'description',
  'sideEffects',
  'keywords',
  'dependencies',
  'peerDependencies',
  'peerDependenciesMeta',
  'exports',
] as const

// The fields of an app's package.json that its published package.json leaves out: what only the repo needs
const APP_FIELDS_LEFT_OUT = new Set(['scripts', 'devkit', 'devDependencies', 'packageManager', 'publishConfig'])

/**
 * The fields of a workspace's package.json that reach its published package.json, as they are in the workspace's
 * package.json. A lib's published package.json is written from its name, version, description, sideEffects, keywords,
 * dependencies, peerDependencies, peerDependenciesMeta and exports (of which the subpaths are published, not the files
 * they name); an app's is the app's package.json without scripts,
 * the settings of devkit (`devkit`), devDependencies, packageManager and publishConfig. A field that is not there is left out.
 *
 * It is the one definition that the builds (`createLibPublishedPackageJson`, `createAppPublishedPackageJson`) and the
 * changeset status read.
 *
 * @param origin - The folder the workspace is in: 'libs' for a lib (`repo.kinds.lib`), anything else for an app.
 */
export function getPackageJsonPublishedFields(packageJson: PackageJson, origin: string): Record<string, unknown> {
  const fields =
    origin === repo.kinds.lib
      ? LIB_FIELDS.map((field) => {
          return [field, packageJson[field]] as const
        })
      : Object.entries(packageJson).filter(([field]) => {
          return !APP_FIELDS_LEFT_OUT.has(field)
        })
  return Object.fromEntries(
    fields.filter(([, value]) => {
      return value !== undefined
    })
  )
}
