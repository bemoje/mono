import type { Workspace } from './Workspace'
import fs from 'fs-extra'

/** The tests directories of the given workspaces, those that are there, as paths from the repo root. */
export function getWorkspaceTestsDirpaths(workspaces: readonly Workspace[]): string[] {
  return workspaces
    .filter((ws) => {
      return fs.existsSync(ws.absolute(ws.testsDir))
    })
    .map((ws) => {
      return ws.testsDir
    })
}
