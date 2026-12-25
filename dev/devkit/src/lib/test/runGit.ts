import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runProgram } from '@bemoje/run/runProgram'

/**
 * Runs git and returns the lines of its stdout, without the empty ones. Paths are written as they are
 * (`core.quotePath=false`), so a non-ASCII path is not quoted.
 *
 * @param options.cwd - Where git runs. Defaults to the repo root.
 * @param options.env - Variables added to the environment of git.
 * @throws {Error} An `ExecaError` when git exits with a code other than 0.
 */
export async function runGit(
  args: readonly string[],
  options: { cwd?: string; env?: Record<string, string> } = {}
): Promise<string[]> {
  const { cwd = getRepoRootDirpath(), env } = options
  const { stdout } = await runProgram('git', ['-c', 'core.quotePath=false', ...args], { cwd, env, lines: true })
  return stdout.filter(Boolean)
}
