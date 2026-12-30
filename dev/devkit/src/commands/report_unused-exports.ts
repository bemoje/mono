import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { findWorkspace } from '../repo/workspaces/findWorkspace'
import { getUnusedExports } from '../repo/exports/getUnusedExports'
import { getUnusedExportsWorkspaces } from '../repo/exports/getUnusedExportsWorkspaces'
import { printReport } from '../lib/report/printReport'
import { renderUnusedExports } from '../lib/report/renderUnusedExports'
import { toUnusedExportsJson } from '../lib/report/toUnusedExportsJson'

/**
 * `dk report unused-exports [workspace]`: prints what nothing uses (`getUnusedExports`, `renderUnusedExports`), per
 * workspace with something to show. Whether the workspace is published is said: an export of a published lib may be for
 * users outside the repo, a dead file is dead all the same. With `--json`, every workspace looked at, a clean one with
 * empty lists. A report: it exits with 0 whatever it finds, with 1 for a workspace that it does not report on.
 *
 * The workspace to report on may be given by its directory name, its path or its package name. Default: every lib, app
 * and dev workspace but the playground.
 */
export async function reportUnusedExportsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['unused-exports']>): Promise<void> {
  const [name] = args
  const reported = getUnusedExportsWorkspaces()
  const selected =
    name === undefined
      ? reported
      : reported.filter((workspace) => {
          return workspace === findWorkspace(name)
        })
  if (!selected.length) {
    logger.error(
      `${name} is not reported on. They are: ${reported
        .map((workspace) => {
          return workspace.name
        })
        .join(', ')}.`
    )
    process.exitCode = 1
    return
  }
  printReport(logger, {
    data: await getUnusedExports(selected),
    isJson: opts.json,
    toText: renderUnusedExports,
    toJson: (looked) => {
      return looked.map(toUnusedExportsJson)
    },
  })
}
