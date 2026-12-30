import { PACKAGE_MANAGERS } from './PACKAGE_MANAGERS'
import type { PackageManager } from './PackageManager'
import { findPackageManagerOfFolder } from '@bemoje/run/findPackageManagerOfFolder'

/**
 * The package manager of the repo that a folder is in (`PackageManager`), as `findPackageManagerOfFolder` of
 * `@bemoje/run` finds it: by the `packageManager` field, then the lock file, else npm.
 */
export function getPackageManager(
  /** Where to look from. */
  dirpath: string = process.cwd()
): PackageManager {
  return PACKAGE_MANAGERS[findPackageManagerOfFolder(dirpath)]
}
