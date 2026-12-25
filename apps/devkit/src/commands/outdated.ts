import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getOutdatedDependencies } from '../lib/dependencies/getOutdatedDependencies'
import { renderOutdatedDependencies } from '../lib/dependencies/renderOutdatedDependencies'

/**
 * Prints the outdated dependencies of every workspace (`getOutdatedDependencies`, `renderOutdatedDependencies`). Exits
 * with 1 when npm cannot be asked.
 */
export async function outdatedAction({ logger }: RunContextOf<DevkitCommands['outdated']>): Promise<void> {
  let outdated
  try {
    outdated = await getOutdatedDependencies()
  } catch (error) {
    logger.error((error as Error).message)
    process.exitCode = 1
    return
  }
  for (const line of renderOutdatedDependencies(outdated)) {
    logger.log(line)
  }
}
