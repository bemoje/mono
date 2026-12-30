import { PACKAGE_MANAGERS } from './PACKAGE_MANAGERS'
import type { PackageManager } from './PackageManager'
import { findPackageManagerOfDirectory } from '@bemoje/run/findPackageManagerOfDirectory'

/**
 * The package manager of the repo that a directory is in: by the field of a package.json that names it, then the lock
 * file, else npm.
 */
export function getPackageManager(
  /** Where to look from. */
  dirpath: string = process.cwd()
): PackageManager {
  return PACKAGE_MANAGERS[findPackageManagerOfDirectory(dirpath)]
}
