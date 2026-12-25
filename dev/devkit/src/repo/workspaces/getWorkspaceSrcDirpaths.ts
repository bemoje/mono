import type { Workspace } from './Workspace'
import fs from 'fs-extra'

/**
 * The src folders of the given workspaces (`Workspace.srcDir`), those that are there: where a
 * dependency graph of the workspaces starts (`createDependencyGraph`).
 */
export function getWorkspaceSrcDirpaths(workspaces: readonly Workspace[]): string[] {
  return workspaces
    .filter((ws) => {
      return fs.existsSync(ws.absolute(ws.srcDir))
    })
    .map((ws) => {
      return ws.srcDir
    })
}
