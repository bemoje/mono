import type { Workspace } from './Workspace'
import { findInnermostWorkspace } from './findInnermostWorkspace'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspace that a file or directory is in, its own directory included. When one workspace is nested in another, the
 * innermost one: the one with the longest path.
 */
export function findWorkspaceContaining(
  /** A path from the repo root, or absolute. */
  fspath: string
): Workspace | undefined {
  return findInnermostWorkspace(fspath, getWorkspaces())
}
