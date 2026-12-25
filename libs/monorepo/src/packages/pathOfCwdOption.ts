import { fileURLToPath } from 'node:url'

/**
 * The folder that the `cwd` option of a function of `@bemoje/run` names, as a path: the current working directory when
 * it is not given.
 */
export function pathOfCwdOption(cwd: string | URL = process.cwd()): string {
  return cwd instanceof URL ? fileURLToPath(cwd) : cwd
}
