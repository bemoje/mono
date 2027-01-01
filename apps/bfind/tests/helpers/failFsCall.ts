import fs from 'node:fs'
import upath from 'upath'
import { vi } from 'vitest'

/**
 * Makes a call of `node:fs` fail with the code for one path, and leaves it as ever for every other, until the mocks
 * are restored.
 */
export function failFsCall(method: 'statSync' | 'readdirSync', failingPath: string, code: string): void {
  const call = fs[method] as (...args: unknown[]) => unknown
  // never: the mock takes and gives what the call does, whichever of its overloads is used
  vi.spyOn(fs, method).mockImplementation(((fspath: unknown, ...rest: unknown[]) => {
    if (upath.toUnix(String(fspath)) === failingPath) {
      throw Object.assign(new Error(`${code}: cannot read ${failingPath}`), {
        code,
        syscall: method,
      })
    }
    return call(fspath, ...rest)
  }) as never)
}
