import type { AppBundleExternals } from './AppBundleExternals'
import type { ConfigProblem } from '../config/ConfigProblem'
import type { Workspace } from '../workspaces/Workspace'
import { getWorkspaces } from '../workspaces/getWorkspaces'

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
  bundleDependencies?: boolean
  external?: string[]
}): AppBundleExternals {
  const { workspace, bundleDependencies = false, external: wanted = [] } = options
  const dependencies = workspace.packageJson.dependencies ?? {}
  const workspaceNames = getWorkspaces().map((ws) => {
    return ws.name
  })
  const isWorkspace = (name: string) => {
    return workspaceNames.includes(name)
  }

  const file = workspace.packageJsonPath
  const problems: ConfigProblem[] = []
  const valid = wanted.filter((name) => {
    const why = isWorkspace(name)
      ? `"${name}" is a workspace of this repo: it is always bundled, so it cannot be external.`
      : Object.hasOwn(dependencies, name)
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

  const external = (bundleDependencies ? valid : Object.keys(dependencies)).filter((name) => {
    return !isWorkspace(name)
  })
  return {
    external,
    noExternal: [
      ...new Set([
        ...Object.keys(dependencies).filter((name) => {
          return !external.includes(name)
        }),
        ...workspaceNames,
      ]),
    ],
    problems,
  }
}
