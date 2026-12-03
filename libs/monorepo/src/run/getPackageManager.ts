import { BuiltPackageFile } from '../build/BuiltPackageFile'
import PACKAGE_MANAGERS from '../internal/PACKAGE_MANAGERS'
import type { PackageManager } from './PackageManager'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * The package manager of the repo that a folder is in (`PackageManager`), as the repo says it: from the folder up, the
 * first folder whose package.json has a `packageManager` field that names one (`"yarn@4.19.0"`), or that has the lock
 * file of one (yarn.lock, pnpm-lock.yaml, package-lock.json). npm, which comes with node, where nothing says.
 *
 * @param dirpath - Where to look from. Defaults to the current working directory.
 */
export function getPackageManager(dirpath: string = process.cwd()): PackageManager {
  const all = Object.values(PACKAGE_MANAGERS)
  for (let dir = upath.resolve(dirpath); ; dir = upath.dirname(dir)) {
    const field = readPackageManagerField(upath.join(dir, BuiltPackageFile.packageJson))
    const found =
      all.find(({ name }) => field?.startsWith(`${name}@`)) ??
      all.find(({ lockfile }) => fs.existsSync(upath.join(dir, lockfile)))
    if (found) {
      return found
    }
    if (upath.dirname(dir) === dir) {
      return PACKAGE_MANAGERS.npm
    }
  }
}

/** The `packageManager` field of a package.json, when it is there and holds a string. */
function readPackageManagerField(filepath: string): string | undefined {
  if (!fs.existsSync(filepath)) {
    return undefined
  }
  const json: unknown = fs.readJsonSync(filepath, { throws: false })
  const field = json && typeof json === 'object' ? (json as Record<string, unknown>).packageManager : undefined
  return typeof field === 'string' ? field : undefined
}
