import fs from 'node:fs'
import path from 'node:path'
import platform from './platform'

/**
 * Throws, with the code ENOENT, when the program cannot be found, so that one that cannot be started rejects on every
 * system. Where a program is looked up by its extensions (Windows), execa runs a name that it cannot find through
 * cmd.exe, which says so and ends with exit code 1, a result instead of an error: there, the program is looked for
 * first, as execa looks for it (a path from the folder it runs in, a bare name on the PATH, each with the extensions
 * of PATHEXT). Elsewhere
 * the system itself fails to start it.
 */
export default function assertProgramFound(
  program: string,
  cwd: string = process.cwd(),
  env: Record<string, string | undefined> = {}
): void {
  if (!platform.isWindows() || isProgramFound(program, cwd, { ...process.env, ...env })) {
    return
  }
  throw Object.assign(
    new Error(`${program} cannot be started: there is no such program in ${cwd} or on the PATH (ENOENT)`),
    { code: 'ENOENT' }
  )
}

function isProgramFound(program: string, cwd: string, env: Record<string, string | undefined>): boolean {
  const pathExts = (getEnv(env, 'PATHEXT') ?? '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean)
  // A name with an extension is tried as it is too
  const namesOf = (base: string) => [...(path.extname(base) ? [base] : []), ...pathExts.map((ext) => base + ext)]
  // A bare name is looked for on the PATH only, as execa does (and as elsewhere), not in the folder it runs in
  const dirpaths = /[\\/:]/.test(program)
    ? ['']
    : (getEnv(env, 'PATH') ?? '')
        .split(';')
        .map((dirpath) => dirpath.replace(/^"(.*)"$/, '$1'))
        .filter(Boolean)
  return dirpaths.some((dirpath) => namesOf(path.resolve(cwd, dirpath, program)).some(isFile))
}

/**
 * A variable of the environment, its name in any case, as the program gets it: the first in sorted order, of those
 * that are set (node leaves out one that is undefined).
 */
function getEnv(env: Record<string, string | undefined>, name: string): string | undefined {
  const key = Object.keys(env)
    .sort()
    .find((key) => key.toUpperCase() === name && env[key] !== undefined)
  return key === undefined ? undefined : env[key]
}

function isFile(filepath: string): boolean {
  return fs.statSync(filepath, { throwIfNoEntry: false })?.isFile() ?? false
}
