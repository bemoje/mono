import type { ReportedNpmVersion } from './ReportedNpmVersion'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { getPublishedVersion } from '../../repo/packages/getPublishedVersion'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { runWorkspaceTasks } from '../../repo/run/runWorkspaceTasks'
import semver from 'semver'
import { toError } from '@bemoje/fn/toError'

const ASKED_AT_A_TIME = 10

/** Asks npm for each lib and app that is not private, and says why of each that it could not be asked of. */
export async function getReportedNpmVersions(): Promise<{ rows: ReportedNpmVersion[]; failures: string[] }> {
  const published = getWorkspaces().filter((workspace) => {
    return workspace.builtKind !== undefined && !workspace.isPrivate
  })
  const reports = await runWorkspaceTasks(published, askNpm, { concurrency: ASKED_AT_A_TIME })
  const rows: ReportedNpmVersion[] = []
  const failures: string[] = []
  for (const report of reports) {
    if (report.state === 'done') {
      rows.push(report.result)
    } else {
      const reason = report.state === 'failed' ? toError(report.error).message : report.reason
      failures.push(`${report.workspace.name}: ${reason}`)
    }
  }
  return { rows, failures }
}

async function askNpm({ name, packageJson }: Workspace): Promise<ReportedNpmVersion> {
  const version = packageJson.version ?? ''
  const npm = await getPublishedVersion(name)
  return { name, version, npm, status: compare(version, npm) }
}

function compare(version: string, npm: string | undefined): ReportedNpmVersion['status'] {
  if (npm === undefined) {
    return 'not on npm'
  }
  if (semver.gt(version, npm)) {
    return 'ahead'
  }
  return semver.lt(version, npm) ? 'behind' : 'same'
}
