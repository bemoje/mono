import type { ReportedWorkspace } from './ReportedWorkspace'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'

/** The workspaces of a repo (`getWorkspaces`), each with its kind (`Workspace.kind`), in the order of their paths. */
export function getReportedWorkspaces(): ReportedWorkspace[] {
  return getWorkspaces().map((workspace) => {
    return {
      path: workspace.path,
      name: workspace.name,
      kind: workspace.kind ?? null,
    }
  })
}
