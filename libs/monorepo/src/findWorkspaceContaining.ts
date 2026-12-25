import type { Workspace } from './Workspace'
import { findInnermostWorkspace } from './workspaces/findInnermostWorkspace'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspace that a file or folder is in, its own folder included. When one workspace is nested in another, the
 * innermost one: the one with the longest path.
 *
 * @param fspath - A path from the repo root, or absolute.
 */
export function findWorkspaceContaining(fspath: string): Workspace | undefined {
  return findInnermostWorkspace(fspath, getWorkspaces())
}
