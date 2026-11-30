import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const [name, ...args] = process.argv.slice(2)

if (!name) {
  console.error('Usage: yarn ws <workspace> <command> [...args]')
  process.exit(1)
}

// Dirnames in libs/ equal their package name without the '@mono/' scope.
const libsDir = fileURLToPath(new URL('../libs/', import.meta.url))
const workspace = existsSync(join(libsDir, name, 'package.json')) ? `@mono/${name}` : name

const result = runYarn(['workspace', workspace, ...args])

if (result.error) {
  throw result.error
}
process.exitCode = result.status ?? 1

/**
 * Runs yarn without a shell, so args reach it exactly as we received them.
 *
 * The `yarn` on PATH is a .cmd shim on Windows, which can only be started through a shell. So we run the JS file
 * that the shim points to with the current node binary instead. Corepack exposes its location via COREPACK_ROOT.
 */
function runYarn(yarnArgs) {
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
