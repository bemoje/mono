import type { WorkspaceLog } from './workspaceLog'
import { runChild } from '@bemoje/monorepo/runChild'

/**
 * Checks a build with publint, as npm packs it from the build's folder, and fails on a warning too. What publint
 * prints goes to the log.
 *
 * @returns What is wrong, or undefined when publint found nothing.
 */
export async function checkWithPublint(distDir: string, log: WorkspaceLog): Promise<string | undefined> {
  const { exitCode } = await runChild('npx', ['--yes', 'publint', '--level', 'warning', '--pack', 'npm'], {
    cwd: distDir,
    onLine: log.line,
  })
  return exitCode ? 'publint found problems in the packed package' : undefined
}
