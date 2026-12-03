import type { Workspace } from './types/Workspace'
import fs from 'fs-extra'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'

/**
 * The src folders of the given workspaces (`getWorkspaceSrcDirpath`), absolute, those that are there: where a
 * dependency graph of the workspaces starts (`createDependencyGraph`).
 */
export function getWorkspaceSrcDirpaths(workspaces: Pick<Workspace, 'path' | 'relativePath'>[]): string[] {
  return workspaces.map((ws) => getWorkspaceSrcDirpath(ws)).filter((dir) => fs.existsSync(dir))
}
