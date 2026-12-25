import type { WorkspaceExport } from './WorkspaceExport'
import { getLibWorkspaces } from '../workspaces/getLibWorkspaces'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { getWorkspaceExports } from './getWorkspaceExports'
import { memoize } from 'es-toolkit/function/memoize'
import upath from 'upath'

/**
 * What each lib of the repo exports that is there when the code runs: its named exports, without the types and
 * without a default export. By the lib's directory name ('string' for libs/string), each list sorted by name.
 *
 * TypeScript reads the exports from the source, so no lib is loaded and none of their code runs. Read once for each
 * repo root.
 */
export const getLibsExports = memoize(
  (): Map<string, WorkspaceExport[]> => {
    const libs = getLibWorkspaces()

    const dirnameOf = (workspace: { path: string }) => {
      return upath.basename(workspace.path)
    }
    const exportsByLib = new Map(
      libs.map((lib) => {
        return [dirnameOf(lib), [] as WorkspaceExport[]]
      })
    )
    for (const exported of getWorkspaceExports(libs)) {
      if (!exported.isTypeOnly && exported.name !== 'default') {
        exportsByLib.get(dirnameOf(exported.workspace))!.push(exported)
      }
    }
    return exportsByLib
  },
  {
    getCacheKey: () => {
      return getRepoRootDirpath()
    },
  }
)
