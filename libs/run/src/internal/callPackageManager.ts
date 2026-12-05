import type { Options } from 'execa'
import type PACKAGE_MANAGERS from './PACKAGE_MANAGERS'
import type { SyncOptions } from 'execa'
import getFileAndArgumentsThatStartPackageManager from './getFileAndArgumentsThatStartPackageManager'

/** The execa call that starts a package manager with its own arguments: yarn, pnpm or npm itself. */
export default function callPackageManager<OptionsType extends Options | SyncOptions>(
  name: keyof typeof PACKAGE_MANAGERS,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  return { ...getFileAndArgumentsThatStartPackageManager(name, args), options }
}
