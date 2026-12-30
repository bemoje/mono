import type { Workspace } from './Workspace'
import fs from 'fs-extra'

/**
 * The source folders of the given workspaces, those that are there: where a dependency graph of the workspaces starts.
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
