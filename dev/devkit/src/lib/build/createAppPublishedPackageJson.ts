import repo from '../../../../../repo.config.ts'
import { AppBuiltFile } from '../../repo/workspaces/AppBuiltFile'
import type { PackageJson } from 'type-fest'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { findImportedWorkspace } from '../../repo/workspaces/findImportedWorkspace'
import { getPackageJsonPublishedFields } from './getPackageJsonPublishedFields'
import { filterKeys } from '@bemoje/iter/filterKeys'

/**
 * The package.json that an app is published with: the app's own package.json, without what only the repo needs
 * (scripts, the settings of devkit, dev dependencies and what says how to install and publish), with the author,
 * license and repository of the root, a bin named after the app's directory, and one for each alias, that point to the
 * file that turns source maps on, and as files those the build wrote.
 *
 * Its dependencies are the external ones alone, with the ranges the app lists. A workspace of the repo is left out of
 * the peer dependencies, their settings and the optional dependencies: it is in the bundle.
 */
export function createAppPublishedPackageJson(options: {
  workspace: Workspace
  rootPackageJson: PackageJson
  /** The dependencies that the bundle leaves out. */
  external: string[]
  /** The files the build wrote, as paths in it. */
  files: readonly string[]
  /** Further names of the bin, beside the app's directory. */
  binAliases?: string[]
}): Record<string, unknown> {
  const { workspace, rootPackageJson: root, external, files, binAliases = [] } = options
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
    files: files.map(escapePattern),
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

// npm reads an entry of the files as a pattern: with these escaped, it matches
// the file of that very name
function escapePattern(file: string): string {
  return file.replaceAll(/[?()[\]{}]|^!/g, String.raw`\$&`)
}
