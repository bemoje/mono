import type { Options } from 'execa'
import PACKAGE_MANAGERS from './PACKAGE_MANAGERS'
import type { RunTarget } from '../types/RunTarget'
import type { SyncOptions } from 'execa'
import callCmd from './callCmd'
import callFileByExtension from './callFileByExtension'
import callNode from './callNode'
import callPosixShell from './callPosixShell'
import callPowerShell from './callPowerShell'
import { fileURLToPath } from 'node:url'
import findBinFileOfInstalledPackage from './findBinFileOfInstalledPackage'
import { findPackageManagerOfFolder } from '../findPackageManagerOfFolder'
import getFileAndArgumentsThatStartPackageManager from './getFileAndArgumentsThatStartPackageManager'
import isFileAScriptThatNodeRuns from './isFileAScriptThatNodeRuns'

/**
 * The file, arguments and options that execa is called with for a target, and whether the processes it starts lose
 * their parent at once (`orphansWhatItStarts`).
 *
 * @throws {Error} If what the target needs is not there: its file, package, interpreter or system.
 * @throws {TypeError} If a `cmd` target is given arguments.
 */
export default function resolveRunTargetToExecaCall<OptionsType extends Options | SyncOptions>(
  target: RunTarget,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  const cwd = options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
  if (typeof target === 'string') {
    return { file: target, fileArguments: args, options }
  }
  if ('file' in target) {
    return callFileByExtension(target.file, args, options, cwd)
  }
  // Before `bin`: a `dlx` target can name a bin too
  if ('dlx' in target) {
    const manager = findPackageManagerOfFolder(cwd)
    const bin = target.bin ?? nameOfPackageWithoutScopeAndVersion(target.dlx)
    const managerArguments = PACKAGE_MANAGERS[manager].argumentsToRunPackageThatIsNotInstalled(
      target.dlx,
      bin,
      args
    )
    return { ...getFileAndArgumentsThatStartPackageManager(manager, managerArguments), options }
  }
  if ('bin' in target) {
    const file = findBinFileOfInstalledPackage(target.of ?? target.bin, target.bin, cwd)
    return isFileAScriptThatNodeRuns(file)
      ? callNode(file, args, options, [])
      : { file, fileArguments: args, options }
  }
  if ('script' in target) {
    const manager = findPackageManagerOfFolder(cwd)
    const managerArguments = PACKAGE_MANAGERS[manager].argumentsToRunScript(target.script, args)
    return { ...getFileAndArgumentsThatStartPackageManager(manager, managerArguments), options }
  }
  if ('packageManager' in target) {
    return { ...getFileAndArgumentsThatStartPackageManager(target.packageManager, args), options }
  }
  if ('bash' in target) {
    return callPosixShell('bash', { code: target.bash }, args, options)
  }
  if ('sh' in target) {
    return callPosixShell('sh', { code: target.sh }, args, options)
  }
  if ('pwsh' in target) {
    return callPowerShell({ code: target.pwsh }, args, options)
  }
  if ('cmd' in target) {
    return callCmd(target.cmd, args, options)
  }
  // `--`: what follows is the code's, also what node would take for its own flag
  return callNode('-e', [target.node, '--', ...args], options, [])
}

/** The bin of a package that is named as the package, without its scope and its version: `@scope/cli@1` is `cli`. */
function nameOfPackageWithoutScopeAndVersion(spec: string): string {
  return spec.replace(/^(@[^/]+\/)?([^@]+).*$/, '$2')
}
