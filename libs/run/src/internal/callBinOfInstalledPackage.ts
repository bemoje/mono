import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { callFileByExtension } from './callFileByExtension'
import { cwdOfChild } from './cwdOfChild'
import { findBinFileOfInstalledPackage } from './findBinFileOfInstalledPackage'

/**
 * The execa call that runs the bin of a package installed from cwd up, as a file: a node script by node, not by the
 * .cmd shim of the package manager.
 *
 * @throws {Error} If the package is not installed there, or names no such bin.
 */
export function callBinOfInstalledPackage<OptionsType extends Options | SyncOptions>(
  bin: string,
  packageName: string,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  return callFileByExtension(findBinFileOfInstalledPackage(packageName, bin, cwdOfChild(options)), args, options)
}
