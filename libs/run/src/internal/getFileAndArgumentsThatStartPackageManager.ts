import type PACKAGE_MANAGERS from './PACKAGE_MANAGERS'
import path from 'node:path'

/**
 * The file and arguments that start a package manager with its arguments. Where corepack started this process
 * (COREPACK_ROOT is set: a script run by the yarn or pnpm of corepack), this node with the JavaScript file of corepack's
 * package manager of that name, the one the repo's `packageManager` field pins; otherwise the program of its name on
 * the PATH (on Windows a .cmd file, which execa starts with each argument as it is). npm is not one corepack provides.
 */
export default function getFileAndArgumentsThatStartPackageManager(
  name: keyof typeof PACKAGE_MANAGERS,
  managerArguments: readonly string[]
): { file: string; fileArguments: readonly string[] } {
  const { COREPACK_ROOT } = process.env
  return COREPACK_ROOT && name !== 'npm'
    ? {
        file: process.execPath,
        fileArguments: [path.join(COREPACK_ROOT, 'dist', `${name}.js`), ...managerArguments],
      }
    : { file: name, fileArguments: managerArguments }
}
