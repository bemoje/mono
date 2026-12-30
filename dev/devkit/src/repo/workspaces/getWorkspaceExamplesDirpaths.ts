import repo from '../../../../../repo.config.ts'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
import upath from 'upath'

/** The directories of examples of the given workspaces, those that are there, as paths from the repo root. */
export function getWorkspaceExamplesDirpaths(workspaces: readonly Workspace[]): string[] {
  return workspaces
    .map((ws) => {
      return upath.join(ws.path, repo.workspace.examples)
    })
    .filter((dir, i) => {
      return fs.existsSync(workspaces[i].absolute(dir))
    })
}
