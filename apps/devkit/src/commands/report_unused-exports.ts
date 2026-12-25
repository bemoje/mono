import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { getUnusedExports } from '@bemoje/monorepo/getUnusedExports'
import { getUnusedExportsWorkspaces } from '@bemoje/monorepo/getUnusedExportsWorkspaces'
import { printReport } from '../lib/report/printReport'
import { renderUnusedExports } from '../lib/report/renderUnusedExports'
import { toUnusedExportsJson } from '../lib/report/toUnusedExportsJson'

/**
 * `dk report unused-exports [workspace]`: prints what nothing uses (`getUnusedExports`, `renderUnusedExports`), per lib
 * and app with something to show. Whether the workspace is published is said: an export of a published lib may be for
 * users outside the repo, a dead file is dead all the same. With `--json`, every workspace looked at, a clean one with
 * empty lists. A report: it exits with 0 whatever it finds, with 1 for a workspace that is not a lib or an app.
 *
 * @param args.workspace - A lib or app by its directory name, its path or its package name. Default: every lib and app
 * but the playground.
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
      `${name} is no lib or app. They are: ${reported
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
