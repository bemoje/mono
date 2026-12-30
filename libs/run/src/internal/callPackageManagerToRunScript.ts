import type { Options } from 'execa'
import { PACKAGE_MANAGERS } from './PACKAGE_MANAGERS'
import type { SyncOptions } from 'execa'
import { callPackageManager } from './callPackageManager'
import { cwdOfChild } from './cwdOfChild'
import { findPackageManagerOfDirectory } from '../findPackageManagerOfDirectory'

/** The execa call that runs a script of the package.json by the package manager of the repo of cwd. */
export function callPackageManagerToRunScript<OptionsType extends Options | SyncOptions>(
  script: string,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const manager = findPackageManagerOfDirectory(cwdOfChild(options))
  return callPackageManager(manager, PACKAGE_MANAGERS[manager].argumentsToRunScript(script, args), options)
}
