import type { Workspace } from './types/Workspace'
import { WorkspaceFolder } from './WorkspaceFolder'
import upath from 'upath'

/**
 * The folder of a workspace that holds its examples: examples in the workspace's folder, beside src
 * (`getWorkspaceSrcDirpath`), and nowhere deeper. Its files are run by hand. A single file of example usage anywhere in
 * a workspace's source is named by its prefix instead (`*.example.*`, `SemanticExtnamePrefix`). Absolute by default,
 * or with `from` 'root' as a path from the repo root ('libs/string/examples').
 */
export function getWorkspaceExamplesDirpath(
  workspace: Pick<Workspace, 'path' | 'relativePath'>,
  from: 'absolute' | 'root' = 'absolute'
): string {
  return upath.join(from === 'root' ? workspace.relativePath : workspace.path, WorkspaceFolder.examples)
}
