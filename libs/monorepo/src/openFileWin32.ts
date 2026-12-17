import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runPwshCommand } from '@bemoje/run/runPwshCommand'

/**
 * Opens a file or an address with the app Windows has for it (`Invoke-Item`).
 *
 * @param options - Those of `runPwshCommand`. `cwd` defaults to the repo root, which a relative `file` is of.
 */
export async function openFileWin32(file: string, options: Parameters<typeof runPwshCommand>[2] = {}) {
  return await runPwshCommand(
    'Invoke-Item $args[0]', // opens the file with its app
    [file],
    { cwd: getRepoRootDirpath(), ...options }
  )
}
