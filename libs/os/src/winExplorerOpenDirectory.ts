import fs from 'node:fs'
import { isWindows } from './isWindows'
import path from 'node:path'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/**
 * Opens a directory in Windows Explorer, or the directory of a file. Works on Windows only. Resolves once Explorer
 * has taken it; Explorer runs on its own.
 */
export async function winExplorerOpenDirectory(fspath: string): Promise<void> {
  if (!isWindows()) {
    throw new Error('Not Windows OS')
  }
  if (!fs.existsSync(fspath)) {
    throw new Error('Path does not exist')
  }
  const stats = await fs.promises.stat(fspath)
  const dirpath = stats.isFile() ? upath.dirname(fspath) : fspath
  // Explorer opens another directory for a path with forward slashes. Its exit
  // code is 1 also when it opened the directory.
  const explorer = runProgram('explorer.exe', [path.win32.normalize(dirpath)], {
    detached: true,
    stdio: 'ignore',
    reject: false,
  })
  explorer.nodeChildProcess.unref()
  await explorer
}
