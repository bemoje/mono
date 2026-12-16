import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { describeFailedRun } from '../lib/describeFailedRun'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import repo from '../../../../repo.config.ts'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'

/**
 * `dk config`: opens repo.config.ts in the editor, the program `editor` of its `programs` (`runRepoProgram`), given the
 * file last, on the terminal of this process. An editor that fails sets its exit code.
 */
export async function configAction(_opts: unknown, { logger }: { logger: Pick<ConsoleLike, 'log' | 'error'> }) {
  const root = getRepoRootDirpath()
  const filepath = upath.join(root, repo.paths.repoConfig)
  const result = await runRepoProgram('editor', [filepath], { cwd: root, stdio: 'inherit', reject: false })
  if (result.failed) {
    logger.error(`The editor could not open ${filepath}: it ${describeFailedRun(result)}.`)
    process.exitCode = exitCodeOfRun(result)
    return
  }
  logger.log('Opened config file in IDE')
}
