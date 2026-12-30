import type { Workspace } from '../workspaces/Workspace'
import upath from 'upath'

// What stands around a path in a package.json as JSON text: its quotes, and in a script what the shell splits on
const AROUND_A_PATH = /[\s"'`=;&|<>()\\]+/

/**
 * Whether a file is named by its path: by the text, from the repo root or as `./<path>` from its workspace, or by the
 * package.json of its workspace, which also goes without `./` (`pathsNamedByPackageJson`).
 *
 * @param text - The files that name others, joined.
 */
export function createIsNamedByPath(
  text: string,
  workspaceOf: (file: string) => Workspace | undefined
): (file: string) => boolean {
  return (file) => {
    if (text.includes(file)) {
      return true
    }
    const workspace = workspaceOf(file)
    if (!workspace) {
      return false
    }
    const path = upath.relative(workspace.path, file)
    return text.includes(`./${path}`) || pathsNamedByPackageJson(workspace).includes(path)
  }
}

/** By the fields that name files, and for an app by what its build copies into the package. */
function pathsNamedByPackageJson(workspace: Workspace): string[] {
  const { bin, browser, files, main, module, scripts, types } = workspace.packageJson
  const words = JSON.stringify([bin, browser, files, main, module, scripts, types]).split(AROUND_A_PATH)
  const copied = workspace.kind === 'app' ? workspace.buildOptions.options.copy : []
  return [...words, ...copied].map((path) => {
    return upath.normalize(path)
  })
}
