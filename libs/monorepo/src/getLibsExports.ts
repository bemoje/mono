import type { WorkspaceExport } from './types/WorkspaceExport'
import { getLibWorkspaces } from './getLibWorkspaces'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceExports } from './getWorkspaceExports'
import { memoize } from 'es-toolkit/function/memoize'
import upath from 'upath'

/**
 * What each lib of the repo exports that is there when the code runs: its named exports, without the types and
 * without a default export. By the lib's directory name ('string' for libs/string), each list sorted by name.
 *
 * TypeScript reads the exports from the source, so no lib is loaded and none of their code runs. Read once for each
 * repo root.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export const getLibsExports = memoize(
  (root: string = getRepoRootDirpath()): Map<string, WorkspaceExport[]> => {
    const libs = getLibWorkspaces(root)

    const dirnameOf = (workspace: { path: string }) => {
      return upath.basename(workspace.path)
    }
    const exportsByLib = new Map(
      libs.map((lib) => {
        return [dirnameOf(lib), [] as WorkspaceExport[]]
      })
    )
    for (const exported of getWorkspaceExports(libs, root)) {
      if (!exported.isTypeOnly && exported.name !== 'default') {
        exportsByLib.get(dirnameOf(exported.workspace))!.push(exported)
      }
    }
    return exportsByLib
  },
  {
    getCacheKey: (root: string = getRepoRootDirpath()) => {
      return root
    },
  }
)
