import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'
import { npmRunPathEnv } from 'npm-run-path'
import platform from './platform'

/**
 * The value of a variable of the environment that execa builds for the child (`env`, `extendEnv`, `preferLocal`); on
 * Windows by its name in any case, as node takes the first in order.
 */
export default function valueOfVariableInEnvironmentOfChild(
  name: string,
  options: Options | SyncOptions
): string | undefined {
  const ownEnv = { ...(options.extendEnv === false ? {} : process.env), ...options.env }
  const localDir = options.localDir ?? options.cwd ?? process.cwd()
  const env = options.preferLocal
    ? npmRunPathEnv({ env: ownEnv, cwd: localDir instanceof URL ? fileURLToPath(localDir) : localDir })
    : ownEnv
  const key = platform.isWindows()
    ? Object.keys(env)
        .sort()
        .find((key) => {
          return key.toUpperCase() === name
        })
    : name
  return key === undefined ? undefined : env[key]
}
