import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { Workspace } from '../workspace/Workspace'
import { getWorkspacePackageJsonPath } from '../workspace/getWorkspacePackageJsonPath'

/** What `getAppBundleExternals` returns. */
export interface AppBundleExternals {
  /** The dependencies that stay outside the bundle, installed beside it: the published package lists them. */
  external: string[]
  /** What goes into the bundle although bundlers leave out the dependencies of a package.json by themselves. */
  noExternal: string[]
  /** The names of `external` that are left out, because they cannot be external, each with why. */
  problems: ConfigProblem[]
}

/**
 * What the bundle of an app leaves out and what it takes in. Every workspace of the repo goes in, whatever the
 * options, and wherever the app's package.json lists it: an app carries all of the repo that it uses in its one file.
 *
 * It never throws: a name in `external` that is a workspace of the repo, or not a dependency of the app, is left out,
 * as if it were not there, and is a problem that names the workspace and the name.
 *
 * @param options.bundleDependencies - The dependencies of the app go into the bundle too, all but `external`.
 * Without it every dependency stays outside.
 * @param options.external - Dependencies that stay outside the bundle (`devkit.build.external`). Each has to be a
 * dependency of the app.
 */
export function getAppBundleExternals(options: {
  workspace: Workspace
  workspaces: Workspace[]
  bundleDependencies?: boolean
  external?: string[]
}): AppBundleExternals {
  const { workspace, workspaces, bundleDependencies = false, external: wanted = [] } = options
  const dependencies = workspace.packageJson.dependencies ?? {}
  const workspaceNames = workspaces.map((ws) => ws.name)
  const isWorkspace = (name: string) => workspaceNames.includes(name)

  const file = getWorkspacePackageJsonPath(workspace, 'root')
  const problems: ConfigProblem[] = []
  const valid = wanted.filter((name) => {
    const why = isWorkspace(name)
      ? `"${name}" is a workspace of this repo: it is always bundled, so it cannot be external.`
      : dependencies[name]
        ? undefined
        : `"${name}" has to be listed in the dependencies of ${file}.`
    if (why) {
      problems.push({
        file,
        key: 'devkit.build.external',
        message: `${file} (${workspace.name}): devkit.build.external: ${why}`,
      })
    }
    return !why
  })

  const external = (bundleDependencies ? valid : Object.keys(dependencies)).filter((name) => !isWorkspace(name))
  return {
    external,
    noExternal: [
      ...new Set([...Object.keys(dependencies).filter((name) => !external.includes(name)), ...workspaceNames]),
    ],
    problems,
  }
}
