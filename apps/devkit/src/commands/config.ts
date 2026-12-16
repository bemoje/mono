import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { describeFailedRun } from '../lib/describeFailedRun'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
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
export async function configAction(_opts: unknown, { logger }: { logger: Pick<ConsoleLike, 'log' | 'error'> }) {
  const root = getRepoRootDirpath()
  const filepath = upath.join(root, repo.paths.repoConfig)
  const result = await runProgram(EDITOR.command, [...EDITOR.args, filepath], {
    cwd: root,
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
