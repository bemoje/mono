import type { DevkitCommands } from '../lib/DevkitCommands'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { backupPlayground } from '../lib/playground/backupPlayground'

/** `dk backup-playground`: commits and pushes the playground's source. A failure is a warning: a push of mono goes on. */
export async function backupPlaygroundAction({
  logger,
}: RunContextOf<DevkitCommands['backup-playground']>): Promise<void> {
  try {
    if (await backupPlayground()) {
      logger.log('Playground backed up: committed and pushed.')
    }
  } catch (error) {
    logger.warn(`The playground was not backed up: ${reasonOfFailure(error)}`)
  }
}

/** The line of git's stderr that says why, or else the first of the error's message. */
function reasonOfFailure(error: unknown): string {
  const stderr = error instanceof ExecaError ? [error.stderr].flat().join('\n').split('\n') : []
  const reason = stderr.find((line) => {
    return /^(fatal:|error:| !)/.test(line)
  })
  return (reason ?? String((error as Error).message).split('\n')[0]).trim()
}
