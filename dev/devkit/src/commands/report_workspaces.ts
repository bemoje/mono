import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getReportedWorkspaces } from '../lib/report/getReportedWorkspaces'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'

/** `dk report workspaces`: prints each workspace with its kind and package name. With `--json`, rows of them. */
export async function reportWorkspacesAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['workspaces']>): Promise<void> {
  printReport(logger, {
    data: getReportedWorkspaces(),
    isJson: opts.json,
    toText: (workspaces) => {
      return renderColumns(
        workspaces.map(({ path, kind, name }) => {
          return [path, kind ?? 'no kind', name]
        }),
        { indent: '' }
      ).join('\n')
    },
  })
}
