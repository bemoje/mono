import fs from 'node:fs'
import upath from 'upath'
import { vi } from 'vitest'

/**
 * Makes `realpath` of the directory fail with the code, as it does for one that there is no right to, or that is gone:
 * no such directory is on every machine. Every other path is resolved as ever, until the mocks are restored.
 */
export function failRealpath(dirpath: string, code: string): void {
  const realpath = fs.realpathSync.native
  vi.spyOn(fs.realpathSync, 'native').mockImplementation((fspath) => {
    if (upath.toUnix(String(fspath)) === dirpath) {
      throw Object.assign(new Error(`${code}: cannot resolve ${dirpath}`), {
        code,
        syscall: 'realpath',
      })
    }
    return realpath(fspath)
  })
}
