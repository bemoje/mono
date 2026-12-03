import type { WorkspaceLog } from './workspaceLog'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'

/**
 * Checks a build with publint, as npm packs it from the build's folder, and fails on a warning too. publint is started
 * as the repo declares it (`runRepoProgram`). What it prints goes to the log.
 *
 * @returns What is wrong, or undefined when publint found nothing.
 */
export async function checkWithPublint(distDir: string, log: WorkspaceLog): Promise<string | undefined> {
  const { failed } = await runRepoProgram('publint', ['--level', 'warning', '--pack', 'npm'], {
    cwd: distDir,
    reject: false,
    onLine: log.line,
  })
  return failed ? 'publint found problems in the packed package' : undefined
}
