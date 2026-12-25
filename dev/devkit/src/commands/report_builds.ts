import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '../repo/workspaces/Workspace'
import { createBuildRecord } from '../lib/build/createBuildRecord'
import { getAppBuiltFiles } from '../lib/build/getAppBuiltFiles'
import { getBuildSharedInputs } from '../lib/build/getBuildSharedInputs'
import { getLibBuiltFiles } from '../lib/build/getLibBuiltFiles'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'
import upath from 'upath'

type BuildRow = { name: string; path: string; status: 'current' | 'not current' }

/**
 * `dk report builds`: prints each lib and app that is not private, `current` when .dist holds a build of the files as
 * they are now (`createBuildRecord`), else `not current`. With `--json`, rows of `{ name, path, status }`.
 */
export async function reportBuildsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['builds']>): Promise<void> {
  const sharedInputs = getBuildSharedInputs()
  const rows = getWorkspaces()
    .filter((workspace) => {
      return workspace.builtKind !== undefined && !workspace.isPrivate
    })
    .map((workspace): BuildRow => {
      const { name, path } = workspace
      return { name, path, status: isBuildCurrent(workspace, sharedInputs) ? 'current' : 'not current' }
    })
  printReport(logger, {
    data: rows,
    isJson: opts.json,
    toText: (found) => {
      return renderColumns(
        found.map(({ name, path, status }) => {
          return [name, path, status]
        })
      ).join('\n')
    },
  })
}

function isBuildCurrent(workspace: Workspace, sharedInputs: string[]): boolean {
  const builtFiles =
    workspace.builtKind === 'lib'
      ? getLibBuiltFiles(workspace.packageJson)
      : getAppBuiltFiles(upath.basename(workspace.path), workspace.buildOptions.options.copy)
  return createBuildRecord(workspace, builtFiles, sharedInputs).isCurrent()
}
