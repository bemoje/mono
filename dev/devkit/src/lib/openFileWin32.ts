import type { RunResult } from '@bemoje/run/RunResult'
import { getRepoRootDirpath } from '../repo/workspaces/getRepoRootDirpath'
import { runPwshCommand } from '@bemoje/run/runPwshCommand'

/**
 * Opens a file or an address with the app Windows has for it (`Start-Process`).
 */
export async function openFileWin32(
  file: string,
  /** The working directory defaults to the repo root, which a relative file path is of. */
  options: Parameters<typeof runPwshCommand>[2] = {}
): Promise<RunResult> {
  return await runPwshCommand(
    'Start-Process $args[0]', // opens the file with its app
    [file],
    { cwd: getRepoRootDirpath(), ...options }
  )
}
