import type { WorkspaceExport } from '@bemoje/monorepo/getWorkspaceExports'
import { getWorkspaceExports } from '@bemoje/monorepo/getWorkspaceExports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { once } from 'es-toolkit'
import upath from 'upath'

/**
 * What each lib of the repo exports that is there when the code runs: its named exports, without the types and
 * without a default export. By the lib's directory name ('string' for libs/string), each list sorted by name.
 *
 * TypeScript reads the exports from the source, so no lib is loaded and none of their code runs. Read once.
 */
export const getLibsExports = once((): Map<string, WorkspaceExport[]> => {
  const libs = getWorkspaces().filter((workspace) => workspace.origin === 'libs')
  const dirnameOf = (workspace: { path: string }) => upath.basename(workspace.path)
  const exportsByLib = new Map(libs.map((lib) => [dirnameOf(lib), [] as WorkspaceExport[]]))

  for (const exported of getWorkspaceExports(libs)) {
    if (!exported.isTypeOnly && exported.name !== 'default') {
      exportsByLib.get(dirnameOf(exported.workspace))!.push(exported)
    }
  }
  return exportsByLib
})
