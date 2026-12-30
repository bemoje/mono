import type { ReportedBuild } from './ReportedBuild'
import { createBuildRecord } from '../build/createBuildRecord'
import { getBuildSharedInputs } from '../build/getBuildSharedInputs'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'

/** Each lib and app that is not private, with whether its finished build is of the files as they are now. */
export function getReportedBuilds(): ReportedBuild[] {
  const sharedInputs = getBuildSharedInputs()
  return getWorkspaces()
    .filter((workspace) => {
      return workspace.builtKind !== undefined && !workspace.isPrivate
    })
    .map((workspace): ReportedBuild => {
      const { name, path } = workspace
      const { isCurrent } = createBuildRecord(workspace, sharedInputs)
      return { name, path, status: isCurrent() ? 'current' : 'not current' }
    })
}
