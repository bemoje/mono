import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ProgramCall } from '../repo/packages/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'
import { describeFailedRun } from '../repo/run/describeFailedRun'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { getRepoMissingDependencyCommands } from '../lib/dependencies/getRepoMissingDependencyCommands'
import { toError } from '@bemoje/fn/toError'

/**
 * Adds the dependencies that the workspaces miss: names and runs each command that adds one. Each command runs in the
 * root, one after the other, without waiting in this process; the lines it prints go to the logger (what it writes to
 * stderr as errors).
 *
 * @throws If a command fails, after the commands after it have run.
 */
export async function missingDependenciesAction({
  logger,
}: RunContextOf<DevkitCommands['missing-dependencies']>): Promise<void> {
  const commands = await getRepoMissingDependencyCommands((command) => {
    logger.info(command.typed)
  })
  await runProgramCalls(commands, logger)
}

// Runs the commands in the root, one after the other
async function runProgramCalls(commands: readonly ProgramCall[], logger: RunContext['logger']): Promise<void> {
  // A command that fails does not stop the ones after it, but it fails the
  // whole: a dependency is still missing
  const failed: string[] = []
  const options = {
    env: getColorEnv(),
    reject: false,
    onLine: (line, stream) => {
      return stream === 'stdout' ? logger.log(line) : logger.error(line)
    },
  } satisfies RunPackageManagerOptions
  for (const command of commands) {
    const cmd = command.typed
    try {
      const result = await RUN_FUNCTION_OF_PACKAGE_MANAGER[command.packageManager](command.args, options)
      if (result.failed) {
        logger.error(`${cmd} ${describeFailedRun(result)}`)
        failed.push(cmd)
      }
    } catch (error) {
      logger.error(toError(error).message)
      failed.push(cmd)
    }
  }
  if (failed.length) {
    throw new Error(`Could not fix the missing dependencies. These commands failed: ${failed.join(', ')}`)
  }
}
