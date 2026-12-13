import { PACKAGE_MANAGERS } from './internal/PACKAGE_MANAGERS'
import type { PackageManager } from './types/PackageManager'
import { findPackageManagerOfFolder } from '@bemoje/run/findPackageManagerOfFolder'

/**
 * The package manager of the repo that a folder is in (`PackageManager`), as `findPackageManagerOfFolder` of
 * `@bemoje/run` finds it: by the `packageManager` field, then the lock file, else npm.
 *
 * @param dirpath - Where to look from. Defaults to the current working directory.
 */
export function getPackageManager(dirpath: string = process.cwd()): PackageManager {
  return PACKAGE_MANAGERS[findPackageManagerOfFolder(dirpath)]
}
