import type { WorkspaceLog } from './workspaceLog'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'

/**
 * Checks a build with publint, as npm packs it from the build's folder, and fails on a warning too. publint is started
 * as the repo declares it (`runRepoProgram`). What it prints goes to the log.
 *
 * @returns What is wrong, or undefined when publint found nothing.
 */
export async function checkWithPublint(distDir: string, log: WorkspaceLog): Promise<string | undefined> {
  const { exitCode } = await runRepoProgram('publint', ['--level', 'warning', '--pack', 'npm'], {
    cwd: distDir,
    onLine: log.line,
  })
  return exitCode ? 'publint found problems in the packed package' : undefined
}
