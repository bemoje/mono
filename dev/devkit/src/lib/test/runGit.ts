import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runProgram } from '@bemoje/run/runProgram'

/**
 * Runs git and returns the lines of its stdout, without the empty ones. Paths are written as they are
 * (`core.quotePath=false`), so a non-ASCII path is not quoted.
 *
 * @throws The error of the process runner when git exits with a code other than 0.
 */
export async function runGit(
  args: readonly string[],
  options: {
    /** Where git runs. Defaults to the repo root. */
    cwd?: string
    /** Variables added to the environment of git. */
    env?: Record<string, string>
  } = {}
): Promise<string[]> {
  const { cwd = getRepoRootDirpath(), env } = options
  const { stdout } = await runProgram('git', ['-c', 'core.quotePath=false', ...args], { cwd, env, lines: true })
  return stdout.filter(Boolean)
}
