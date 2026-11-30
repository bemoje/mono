import type { SpawnSyncReturns } from 'node:child_process'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

/**
 * Runs yarn without a shell, so args reach it exactly as we received them.
 *
 * The `yarn` on PATH is a .cmd shim on Windows, which can only be started through a shell. So we run the JS file
 * that the shim points to with the current node binary instead. Corepack exposes its location via COREPACK_ROOT.
 */
function runYarn(yarnArgs: string[]): SpawnSyncReturns<Buffer> {
  const { COREPACK_ROOT } = process.env
  if (COREPACK_ROOT) {
    const yarnJs = join(COREPACK_ROOT, 'dist', 'yarn.js')
    return spawnSync(process.execPath, [yarnJs, ...yarnArgs], { stdio: 'inherit' })
  }
  // Not started by corepack's yarn: only Windows needs the shell to resolve the shim.
  if (process.platform !== 'win32') {
    return spawnSync('yarn', yarnArgs, { stdio: 'inherit' })
  }
  return spawnSync(['yarn', ...yarnArgs].join(' '), { stdio: 'inherit', shell: true })
}

/**
 * Runs yarn and makes this process exit with the same code. For scripts that only wrap a yarn command.
 */
export function forwardToYarn(yarnArgs: string[]): void {
  const result = runYarn(yarnArgs)
  if (result.error) {
    throw result.error
  }
  process.exitCode = result.status ?? 1
}
