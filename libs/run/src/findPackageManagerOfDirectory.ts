import { isSystemError } from './internal/isSystemError'
import { toError } from '@bemoje/fn/toError'
import { PACKAGE_MANAGER_LOCKFILES } from './PACKAGE_MANAGER_LOCKFILES'
import fs from 'node:fs'
import path from 'node:path'
import { keysOf } from '@bemoje/iter/keysOf'

/**
 * The package manager of the repo that a directory is in, as the repo says it: from the directory up, the first directory
 * whose package.json names one (`"packageManager": "yarn@4.19.0"`), or that has the lock file of one. npm, which
 * comes with node, where nothing says.
 */
export function findPackageManagerOfDirectory(directory: string): 'yarn' | 'pnpm' | 'npm' {
  const names = keysOf(PACKAGE_MANAGER_LOCKFILES)
  for (let current = path.resolve(directory); ; current = path.dirname(current)) {
    const field = readPackageManagerField(path.join(current, 'package.json'))
    const found =
      names.find((name) => {
        return field?.startsWith(`${name}@`)
      }) ??
      names.find((name) => {
        return fs.existsSync(path.join(current, PACKAGE_MANAGER_LOCKFILES[name]))
      })
    if (found) {
      return found
    }
    if (path.dirname(current) === current) {
      return 'npm'
    }
  }
}

function readPackageManagerField(filepath: string): string | undefined {
  let json: unknown
  try {
    json = JSON.parse(fs.readFileSync(filepath, 'utf8'))
  } catch (error) {
    // Not there, not readable, or no JSON: it says nothing
    if (!isSystemError(error) && !(error instanceof SyntaxError)) {
      throw toError(error)
    }
    return undefined
  }
  const field = json && typeof json === 'object' ? (json as Record<string, unknown>).packageManager : undefined
  return typeof field === 'string' ? field : undefined
}
