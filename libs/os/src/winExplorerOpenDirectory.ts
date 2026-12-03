import fs from 'fs-extra'
import { isWindows } from './isWindows'
import path from 'node:path'
import { run } from '@bemoje/run/run'
import upath from 'upath'

/**
 * Opens a directory in Windows Explorer, or the directory of a file. Works on Windows only. Resolves once Explorer
 * has taken it; Explorer runs on its own.
 */
export async function winExplorerOpenDirectory(fspath: string) {
  if (!isWindows()) {
    throw new Error('Not Windows OS')
  }
  if (!(await fs.exists(fspath))) {
    throw new Error('Path does not exist')
  }
  const stats = await fs.stat(fspath)
  const dirpath = stats.isFile() ? upath.dirname(fspath) : fspath
  // Explorer opens another folder for a path with forward slashes. Its exit code is 1 also when it opened the folder.
  const explorer = run('explorer.exe', [path.win32.normalize(dirpath)], {
    detached: true,
    stdio: 'ignore',
    reject: false,
  })
  explorer.nodeChildProcess.unref()
  await explorer
}
