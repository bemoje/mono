import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ProgramCall } from '@bemoje/monorepo/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { getRepoMissingDependencyCommands } from '@bemoje/monorepo/getRepoMissingDependencyCommands'
import { toError } from '@bemoje/object/toError'

/**
 * Adds the dependencies that the workspaces miss: names and runs each command that adds one
 * (`getRepoMissingDependencyCommands`). Each command runs in the root, one after the other, without waiting in this
 * process; the lines it prints go to the logger (what it writes to stderr to its `error`).
 *
 * @throws {Error} If a command fails, after the commands after it have run.
 */
export async function missingDependenciesAction({
  logger,
}: RunContextOf<DevkitCommands['missing-dependencies']>): Promise<void> {
  const commands = await getRepoMissingDependencyCommands()
  for (const command of commands) {
    logger.info(command.typed)
  }
  await runProgramCalls(commands, logger)
}

/** Runs the commands in the root, one after the other. */
async function runProgramCalls(commands: readonly ProgramCall[], logger: RunContext['logger']): Promise<void> {
  // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
  const failed: string[] = []
  const options = {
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
