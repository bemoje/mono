import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'
import { isProgramGivenAsPath } from './isProgramGivenAsPath'
import path from 'node:path'
import { platform } from './platform'
import { valueOfVariableInEnvironmentOfChild } from './valueOfVariableInEnvironmentOfChild'
import { whichCommandSync } from 'which-command'

/**
 * The full path of a program, or undefined when there is none: a name (no `/`, on Windows no `\` or `:`) in the
 * directories of the PATH of the child's environment only, never in cwd unless the PATH names it; a path from cwd. On
 * Windows with an extension of PATHEXT, by which-command, which execa uses.
 */
export function findProgramOnPathOfChild(program: string, options: Options | SyncOptions): string | undefined {
  const cwd = options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
  const extension = path.extname(program)
  const pathExt = valueOfVariableInEnvironmentOfChild('PATHEXT', options)
  const lookup = {
    cwd,
    pathExt: platform.isWindows() && extension ? `${extension}${path.delimiter}${pathExt ?? ''}` : pathExt,
  }
  if (isProgramGivenAsPath(program)) {
    return whichCommandSync(path.resolve(cwd, program), lookup)
  }
  for (const directory of (valueOfVariableInEnvironmentOfChild('PATH', options) ?? '').split(path.delimiter)) {
    const unquoted = platform.isWindows() ? directory.replace(/^"(.+)"$/, '$1') : directory
    const found = unquoted ? whichCommandSync(path.resolve(cwd, unquoted, program), lookup) : undefined
    if (found) {
      return found
    }
  }
  return undefined
}
