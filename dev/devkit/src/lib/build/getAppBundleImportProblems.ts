import type { AppBundleImportProblems } from './AppBundleImportProblems'
import { findImportedWorkspace } from '../../repo/workspaces/findImportedWorkspace'

/**
 * Checks what the bundle of an app imports: everything it imports has to be there where the published package is
 * installed. A workspace of the repo is not (it has to be in the bundle), and a package is only when the published
 * package.json lists it as a dependency or peer dependency.
 */
export function getAppBundleImportProblems(options: {
  /** What the bundle imports. */
  imported: string[]
  /** The published one. */
  packageJson: { dependencies?: Record<string, unknown>; peerDependencies?: Record<string, unknown> }
  /** Packages that the bundle imports only where they happen to be installed. */
  optionalImports?: string[]
}): AppBundleImportProblems {
  const { imported, packageJson, optionalImports = [] } = options
  const isWorkspace = (name: string) => {
    return !!findImportedWorkspace(name)
  }
  return {
    notBundled: imported.filter(isWorkspace),
    unlisted: imported.filter((name) => {
      return (
        !isWorkspace(name) &&
        !Object.hasOwn(packageJson.dependencies ?? {}, name) &&
        !Object.hasOwn(packageJson.peerDependencies ?? {}, name) &&
        !optionalImports.includes(name)
      )
    }),
  }
}
