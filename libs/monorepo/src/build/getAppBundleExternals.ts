import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '../workspace/Workspace'

/** What `getAppBundleExternals` returns. */
export interface AppBundleExternals {
  /** The dependencies that stay outside the bundle, installed beside it: the published package lists them. */
  external: string[]
  /** What goes into the bundle although bundlers leave out the dependencies of a package.json by themselves. */
  noExternal: string[]
}

/**
 * What the bundle of an app leaves out and what it takes in. Every workspace of the repo goes in, whatever the
 * options, and wherever the app's package.json lists it: an app carries all of the repo that it uses in its one file.
 *
 * @param options.bundleDependencies - The dependencies of the app go into the bundle too, all but `external`.
 * Without it every dependency stays outside.
 * @param options.external - Dependencies that stay outside the bundle. Each has to be a dependency of the app.
 * @throws {Error} If a name in `external` is a workspace of the repo, or not a dependency of the app.
 */
export function getAppBundleExternals(options: {
  workspace: Workspace
  workspaces: Workspace[]
  bundleDependencies?: boolean
  external?: string[]
}): AppBundleExternals {
  const { workspace, workspaces, bundleDependencies = false, external: wanted = [] } = options
  const dependencies = (workspace.packageJson as PackageJson).dependencies ?? {}
  const workspaceNames = workspaces.map((ws) => ws.name)
  const isWorkspace = (name: string) => workspaceNames.includes(name)

  for (const name of wanted) {
    if (isWorkspace(name)) {
      throw new Error(`"${name}" is a workspace of this repo: it is always bundled, so it cannot be external`)
    }
    if (!dependencies[name]) {
      throw new Error(
        `External package "${name}" must be listed in the dependencies of ${workspace.relativePath}/package.json`
      )
    }
  }

  const external = (bundleDependencies ? wanted : Object.keys(dependencies)).filter((name) => !isWorkspace(name))
  return {
    external,
    noExternal: [
      ...new Set([...Object.keys(dependencies).filter((name) => !external.includes(name)), ...workspaceNames]),
    ],
  }
}
