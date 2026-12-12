import type { AppBundleImportProblems } from './types/AppBundleImportProblems'
import type { Workspace } from './Workspace'
import { findImportedWorkspace } from './findImportedWorkspace'

/**
 * Checks what the bundle of an app imports: everything it imports has to be there where the published package is
 * installed. A workspace of the repo is not (it has to be in the bundle), and a package is only when the published
 * package.json lists it as a dependency or peer dependency.
 *
 * @param options.imported - What the bundle imports (`getImportedPackageNames`).
 * @param options.packageJson - The published package.json (`createAppPublishedPackageJson`).
 * @param options.optionalImports - Packages that the bundle imports only where they happen to be installed.
 */
export function getAppBundleImportProblems(options: {
  imported: string[]
  workspaces: Workspace[]
  packageJson: { dependencies?: Record<string, unknown>; peerDependencies?: Record<string, unknown> }
  optionalImports?: string[]
}): AppBundleImportProblems {
  const { imported, workspaces, packageJson, optionalImports = [] } = options
  const isWorkspace = (name: string) => {
    return !!findImportedWorkspace(name, workspaces)
  }
  return {
    notBundled: imported.filter(isWorkspace),
    unlisted: imported.filter((name) => {
      return (
        !isWorkspace(name) &&
        !packageJson.dependencies?.[name] &&
        !packageJson.peerDependencies?.[name] &&
        !optionalImports.includes(name)
      )
    }),
  }
}
