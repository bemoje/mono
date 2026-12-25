import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createPkgDepsReport } from '../lib/report/createPkgDepsReport'
import { findWorkspace } from '../repo/workspaces/findWorkspace'
import { printReport } from '../lib/report/printReport'
import { renderTree } from '../lib/report/renderTree'

/**
 * `dk report pkg-deps [workspaces...]`: prints, per workspace, what it depends on and the workspaces that depend on it
 * (`createPkgDepsReport`). Exits with 1 for a workspace that is not found.
 */
export async function reportPkgDepsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['pkg-deps']>): Promise<void> {
  const [names] = args
  const selected = (names ?? []).map((name) => {
    return { name, found: findWorkspace(name) }
  })
  const unknown = selected.filter(({ found }) => {
    return !found
  })
  if (unknown.length) {
    logger.error(
      `Not a workspace: ${unknown
        .map(({ name }) => {
          return name
        })
        .join(', ')}.`
    )
    process.exitCode = 1
    return
  }
  const foundNames = names?.length
    ? selected.map(({ found }) => {
        // there is one: an unknown name has ended the run
        return found!.name
      })
    : undefined
  printReport(logger, { data: await createPkgDepsReport(foundNames), isJson: opts.json, toText: renderTree })
}
