import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'
import { npmRunPathEnv } from 'npm-run-path'
import path from 'node:path'
import platform from './platform'
import { whichCommandSync } from 'which-command'

/**
 * The full path of the program that execa would start for a name or a path, or undefined when there is none: on the
 * PATH of the child's environment as execa builds it (`env`, `extendEnv`, `preferLocal`), on Windows with an
 * extension of PATHEXT, by which-command, which execa uses.
 */
export default function findProgramAsExecaWouldStartIt(
  program: string,
  options: Options | SyncOptions
): string | undefined {
  const cwd = toPath(options.cwd ?? process.cwd())
  const ownEnv = { ...(options.extendEnv === false ? {} : process.env), ...options.env }
  const env = options.preferLocal ? npmRunPathEnv({ env: ownEnv, cwd: toPath(options.localDir ?? cwd) }) : ownEnv
  const extension = path.extname(program)
  const pathExt = valueOfVariable(env, 'PATHEXT')
  return whichCommandSync(program, {
    cwd,
    path: valueOfVariable(env, 'PATH') ?? '',
    pathExt: platform.isWindows() && extension ? `${extension}${path.delimiter}${pathExt ?? ''}` : pathExt,
  })
}

function toPath(pathOrUrl: string | URL): string {
  return pathOrUrl instanceof URL ? fileURLToPath(pathOrUrl) : pathOrUrl
}

/** The value of an environment variable; on Windows by its name in any case, as node takes the first in order. */
function valueOfVariable(env: Record<string, string | undefined>, name: string): string | undefined {
  const key = platform.isWindows()
    ? Object.keys(env)
        .sort()
        .find((key) => key.toUpperCase() === name)
    : name
  return key === undefined ? undefined : env[key]
}
