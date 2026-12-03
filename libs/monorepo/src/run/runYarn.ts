import crossSpawn from 'cross-spawn'
import { getYarnCommand } from './getYarnCommand'

/**
 * Runs yarn with the given arguments, waits for it, and returns its exit code. Each argument reaches yarn as it is.
 *
 * Yarn is started as `getYarnCommand` says, through cross-spawn: the `yarn` on the PATH is a .cmd file on Windows, which
 * only a shell can start, and cross-spawn quotes each argument for that shell. Node itself it starts directly.
 *
 * @param options.stdio - Defaults to 'inherit'.
 * @throws {Error} If yarn cannot be started at all.
 */
export function runYarn(
  args: string[],
  options: { cwd?: string; stdio?: 'inherit' | 'pipe' | 'ignore' } = {}
): number {
  const { command, args: commandArgs } = getYarnCommand(args)
  const result = crossSpawn.sync(command, commandArgs, { cwd: options.cwd, stdio: options.stdio ?? 'inherit' })
  if (result.error) {
    throw result.error
  }
  return result.status ?? 1
}
