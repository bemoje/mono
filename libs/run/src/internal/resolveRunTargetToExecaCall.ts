import type { Options } from 'execa'
import PACKAGE_MANAGERS from './PACKAGE_MANAGERS'
import type { RunTarget } from '../types/RunTarget'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'
import findBinFileOfInstalledPackage from './findBinFileOfInstalledPackage'
import findPackageManagerOfFolder from './findPackageManagerOfFolder'
import findTsxLoaderInstalledFromFolder from './findTsxLoaderInstalledFromFolder'
import getFileAndArgumentsThatStartPackageManager from './getFileAndArgumentsThatStartPackageManager'
import isFileAScriptThatNodeRuns from './isFileAScriptThatNodeRuns'

/**
 * The file, arguments and options that execa is called with for a target. A node child gets no `nodeOptions` of this
 * process unless the caller gives them: execa's default is `process.execArgv`.
 *
 * @throws {Error} If the bin's package or tsx is not installed where it runs.
 * @throws {TypeError} If a `shell` target is given arguments.
 */
export default function resolveRunTargetToExecaCall<OptionsType extends Options | SyncOptions>(
  target: RunTarget,
  args: readonly string[],
  options: OptionsType
): {
  file: string
  fileArguments: readonly string[]
  options: OptionsType & Pick<Options, 'node' | 'nodeOptions' | 'shell'>
} {
  const cwd = options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
  if (typeof target === 'string') {
    return { file: target, fileArguments: args, options }
  }
  if ('node' in target) {
    return runByNode(target.node, args, options, [])
  }
  if ('ts' in target) {
    return runByNode(target.ts, args, options, ['--import', findTsxLoaderInstalledFromFolder(cwd)])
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
      ? runByNode(file, args, options, [])
      : { file, fileArguments: args, options }
  }
  if ('script' in target) {
    const manager = findPackageManagerOfFolder(cwd)
    const managerArguments = PACKAGE_MANAGERS[manager].argumentsToRunScript(target.script, args)
    return { ...getFileAndArgumentsThatStartPackageManager(manager, managerArguments), options }
  }
  if (args.length) {
    throw new TypeError(`A shell target takes no args: put them in its command line (${target.shell}).`)
  }
  const isShellNamed = typeof options.shell === 'string' || options.shell instanceof URL
  return {
    file: target.shell,
    fileArguments: [],
    options: { ...options, shell: isShellNamed ? options.shell : true },
  }
}

function runByNode<OptionsType extends Options | SyncOptions>(
  file: string,
  args: readonly string[],
  options: OptionsType,
  loaderOptions: readonly string[]
) {
  const nodeOptions = [...loaderOptions, ...(options.nodeOptions ?? [])]
  return { file, fileArguments: args, options: { ...options, node: true, nodeOptions } }
}

/** The bin of a package that is named as the package, without its scope and its version: `@scope/cli@1` is `cli`. */
function nameOfPackageWithoutScopeAndVersion(spec: string): string {
  return spec.replace(/^(@[^/]+\/)?([^@]+).*$/, '$2')
}
