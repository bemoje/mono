import repo from '../../../../../repo.config.ts'
import { AppBuiltFile } from '../../repo/workspaces/AppBuiltFile'
import type { PackageJson } from 'type-fest'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { findImportedWorkspace } from '../../repo/workspaces/findImportedWorkspace'
import { getPackageJsonPublishedFields } from './getPackageJsonPublishedFields'
import { filterKeys } from '@bemoje/iter/filterKeys'

/**
 * The package.json that an app is published with: the app's own package.json, without what only the repo needs
 * (scripts, the settings of devkit, devDependencies, packageManager and publishConfig), with the author, license and
 * repository of the root, a bin named after the app's directory, and one for each alias, that point to `<dirname>.mjs`,
 * and as files the bundle, its source map, that bin file (`AppBuiltFile`) and the copied files.
 *
 * Its dependencies are the external ones alone, with the ranges the app lists. A workspace of the repo is left out of
 * the peer dependencies, peerDependenciesMeta and optionalDependencies: it is in the bundle.
 *
 * @param options.external - The dependencies that the bundle leaves out (`getAppBundleExternals`).
 * @param options.copy - The files of the app's folder that are published as they are.
 * @param options.binAliases - Names of the bin beside the app's directory (`devkit.build.binAliases`).
 */
export function createAppPublishedPackageJson(options: {
  workspace: Workspace
  rootPackageJson: PackageJson
  external: string[]
  copy?: string[]
  binAliases?: string[]
}): Record<string, unknown> {
  const { workspace, rootPackageJson: root, external, copy = [], binAliases = [] } = options
  const pkg = workspace.packageJson as PackageJson
  const dirname = workspace.path.split('/').at(-1)!
  const isWorkspace = (name: string) => {
    return !!findImportedWorkspace(name)
  }
  const withoutWorkspaces = (packages: Partial<Record<string, unknown>> | undefined) => {
    const kept = filterKeys(packages ?? {}, (name) => {
      return !isWorkspace(name)
    })
    return Object.keys(kept).length ? kept : undefined
  }
  return {
    ...getPackageJsonPublishedFields(pkg, repo.kinds.app),
    bin: Object.fromEntries(
      [dirname, ...binAliases].map((name) => {
        return [name, AppBuiltFile.bin(dirname)]
      })
    ),
    main: `./${AppBuiltFile.bundle(dirname)}`,
    module: `./${AppBuiltFile.bin(dirname)}`,
    files: [AppBuiltFile.bin(dirname), AppBuiltFile.bundle(dirname), AppBuiltFile.sourceMap(dirname), ...copy],
    license: root.license,
    author: root.author,
    repository: { ...(root.repository as object), directory: workspace.path },
    dependencies: Object.fromEntries(
      external.map((name) => {
        return [name, pkg.dependencies?.[name]]
      })
    ),
    peerDependencies: withoutWorkspaces(pkg.peerDependencies),
    peerDependenciesMeta: withoutWorkspaces(pkg.peerDependenciesMeta),
    optionalDependencies: withoutWorkspaces(pkg.optionalDependencies),
  }
}
