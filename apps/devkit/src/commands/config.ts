import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import repo from '../../../../repo.config.ts'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/** The editor that opens a file and waits until it is closed. */
const EDITOR = { command: 'code', args: ['-w'] } as const

/**
 * `dk config`: opens repo.config.ts in the editor (`EDITOR`), given the file, on the terminal of this process, in the
 * root. An editor that fails sets its exit code.
 */
export async function configAction({ logger }: RunContextOf<DevkitCommands['config']>): Promise<void> {
  const filepath = upath.join(getRepoRootDirpath(), repo.paths.repoConfig)
  const result = await runProgram(EDITOR.command, [...EDITOR.args, filepath], {
    stdio: 'inherit',
    reject: false,
  })
  if (result.failed) {
    logger.error(`The editor could not open ${filepath}: it ${describeFailedRun(result)}.`)
    process.exitCode = exitCodeOfRun(result)
    return
  }
  logger.log('Opened config file in IDE')
}
