import { fileURLToPath } from 'node:url'

/**
 * The directory that the `cwd` option of a run of a program names, as a path: the current working directory when it is not
 * given.
 */
export function pathOfCwdOption(cwd: string | URL = process.cwd()): string {
  return cwd instanceof URL ? fileURLToPath(cwd) : cwd
}
