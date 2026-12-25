import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '../repo/workspaces/Workspace'
import { getPublishedVersion } from '../repo/packages/getPublishedVersion'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'
import { runWorkspaceTasks } from '../repo/run/runWorkspaceTasks'
import semver from 'semver'
import { toError } from '@bemoje/object/toError'

const ASKED_AT_A_TIME = 10

type NpmStatus = 'same' | 'ahead' | 'behind' | 'not on npm'
type NpmRow = { name: string; version: string; npm: string | undefined; status: NpmStatus }

/**
 * `dk report npm`: prints each lib and app that is not private with its version here, the latest on npm
 * (`getPublishedVersion`), and whether they are the same, here is ahead or behind, or npm has no such package. With
 * `--json`, the rows. Exits with 1 when npm cannot be asked.
 */
export async function reportNpmAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['npm']>): Promise<void> {
  const published = getWorkspaces().filter((workspace) => {
    return workspace.builtKind !== undefined && !workspace.isPrivate
  })
  const reports = await runWorkspaceTasks(published, askNpm, { concurrency: ASKED_AT_A_TIME })
  const rows: NpmRow[] = []
  for (const report of reports) {
    if (report.state === 'done') {
      rows.push(report.result)
    } else {
      const reason = report.state === 'failed' ? toError(report.error).message : report.reason
      logger.error(`${report.workspace.name}: ${reason}`)
      process.exitCode = 1
    }
  }
  printReport(logger, {
    data: rows,
    isJson: opts.json,
    toText: (found) => {
      return renderColumns(
        found.map(({ name, version, npm, status }) => {
          return [name, version, npm ?? '-', status]
        })
      ).join('\n')
    },
  })
}

async function askNpm({ name, packageJson }: Workspace): Promise<NpmRow> {
  const version = packageJson.version ?? ''
  const npm = await getPublishedVersion(name)
  return { name, version, npm, status: compare(version, npm) }
}

function compare(version: string, npm: string | undefined): NpmStatus {
  if (npm === undefined) {
    return 'not on npm'
  }
  if (semver.gt(version, npm)) {
    return 'ahead'
  }
  return semver.lt(version, npm) ? 'behind' : 'same'
}
