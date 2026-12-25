import type { DevkitCommands } from '../lib/DevkitCommands'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { backupNestedRepo } from '../lib/backup/backupNestedRepo'
import { nestedRepos } from '../lib/backup/nestedRepos'

/** `dk backup`: commits and pushes the nested repos. A failure is a warning: a push of mono goes on. */
export async function backupAction({ logger }: RunContextOf<DevkitCommands['backup']>): Promise<void> {
  await Promise.all(
    nestedRepos.map(async (nestedRepo) => {
      try {
        if (await backupNestedRepo(nestedRepo)) {
          logger.log(`Backed up ${nestedRepo.name}: committed and pushed.`)
        }
      } catch (error) {
        logger.warn(`Could not back up ${nestedRepo.name}: ${reasonOfFailure(error)}`)
      }
    })
  )
}

/** The line of a failed program's stderr that says why, or else the first of the error's message. */
function reasonOfFailure(error: unknown): string {
  const stderr = error instanceof ExecaError ? [error.stderr].flat().join('\n').split('\n') : []
  const reason = stderr.find((line) => {
    return /^(fatal:|error:| !)/.test(line)
  })
  return (reason ?? String((error as Error).message).split('\n')[0]).trim()
}
