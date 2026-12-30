import type { Options } from 'execa'
import { PACKAGE_MANAGERS } from './PACKAGE_MANAGERS'
import type { SyncOptions } from 'execa'
import { callPackageManager } from './callPackageManager'
import { cwdOfChild } from './cwdOfChild'
import { findPackageManagerOfDirectory } from '../findPackageManagerOfDirectory'

/**
 * The execa call that fetches a package that is not installed and runs its bin, by the package manager of the repo of
 * cwd. The bin is by default the one named as the package, without its scope and version: `@scope/cli@1` is `'cli'`.
 */
export function callPackageManagerToRunPackageThatIsNotInstalled<OptionsType extends Options | SyncOptions>(
  packageSpec: string,
  bin: string | undefined,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const manager = findPackageManagerOfDirectory(cwdOfChild(options))
  const binName = bin ?? packageSpec.replace(/^(@[^/]+\/)?([^@]+).*$/, '$2')
  const managerArguments = PACKAGE_MANAGERS[manager].argumentsToRunPackageThatIsNotInstalled(
    packageSpec,
    binName,
    args
  )
  return callPackageManager(manager, managerArguments, options)
}
