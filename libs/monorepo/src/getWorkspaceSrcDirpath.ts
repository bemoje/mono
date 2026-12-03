import type { Workspace } from './types/Workspace'
import { WorkspaceFolder } from './WorkspaceFolder'
import upath from 'upath'

/**
 * The folder of a workspace that holds its source: src in the workspace's folder. Absolute by default, or with `from`
 * 'root' as a path from the repo root ('libs/string/src').
 */
export function getWorkspaceSrcDirpath(
  workspace: Pick<Workspace, 'path' | 'relativePath'>,
  from: 'absolute' | 'root' = 'absolute'
): string {
  return upath.join(from === 'root' ? workspace.relativePath : workspace.path, WorkspaceFolder.src)
}
