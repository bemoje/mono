import type { WorkspaceKind } from '../../repo/workspaces/WorkspaceKind'

/** A workspace of the repo, by its path from the root, with its name and its kind (`Workspace.kind`). */
export interface ReportedWorkspace {
  path: string
  name: string
  /** Null for a workspace of no kind. */
  kind: WorkspaceKind | null
}
