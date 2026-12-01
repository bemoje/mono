import cp from 'node:child_process'
import crossSpawn from 'cross-spawn'
import upath from 'upath'

/**
 * Runs yarn with the given arguments, waits for it, and returns its exit code. Each argument reaches yarn as it is.
 *
 * When corepack started the yarn that runs this (COREPACK_ROOT is set), the JavaScript file of that yarn is run with
 * this node. Otherwise the `yarn` on the PATH runs, through cross-spawn: on Windows it is a .cmd file, which only a
 * shell can start, and cross-spawn quotes each argument for that shell.
 *
 * @param options.stdio - Defaults to 'inherit'.
 * @throws {Error} If yarn cannot be started at all.
 */
export function runYarn(
  args: string[],
  options: { cwd?: string; stdio?: 'inherit' | 'pipe' | 'ignore' } = {}
): number {
  const spawnOptions = { cwd: options.cwd, stdio: options.stdio ?? 'inherit' }
  const { COREPACK_ROOT } = process.env
  const result = COREPACK_ROOT
    ? cp.spawnSync(process.execPath, [upath.join(COREPACK_ROOT, 'dist', 'yarn.js'), ...args], spawnOptions)
    : crossSpawn.sync('yarn', args, spawnOptions)
  if (result.error) {
    throw result.error
  }
  return result.status ?? 1
}
