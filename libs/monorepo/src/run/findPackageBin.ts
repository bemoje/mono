import fs from 'fs-extra'
import pathe from 'pathe'
import upath from 'upath'

/**
 * The bin file of an installed package, as an absolute path: the file that the `bin` of the package's package.json
 * names. The package is looked for in the node_modules of the given directory, then of each directory above it, as
 * node looks for it. Run it with node (`node <file>`): no shell and no .cmd file is between the caller and the tool,
 * so each argument reaches the tool as it is, also on Windows.
 *
 * @param binName - Defaults to the package name without its scope.
 * @param fromDirpath - Defaults to the current working directory.
 * @throws {Error} If the package is not installed there, or names no such bin.
 */
export function findPackageBin(
  packageName: string,
  binName: string = packageName.split('/').at(-1)!,
  fromDirpath: string = process.cwd()
): string {
  // TODO: upath --> pathe dependency swap.
  for (let dirpath = upath.resolve(fromDirpath); ; dirpath = upath.dirname(dirpath)) {
    const packageDirpath = pathe.join(dirpath, 'node_modules', packageName)
    const packageJsonPath = pathe.join(packageDirpath, 'package.json')
    if (fs.existsSync(packageJsonPath)) {
      const { bin } = fs.readJsonSync(packageJsonPath) as { bin?: string | Record<string, string> }
      // A bin that is a string is named after the package, without its scope
      const file =
        typeof bin === 'string' ? (binName === packageName.split('/').at(-1) ? bin : undefined) : bin?.[binName]
      if (!file) {
        throw new Error(`The package ${packageName} has no bin named ${binName}.`)
      }
      return pathe.join(packageDirpath, file)
    }
    // TODO: upath --> pathe dependency swap.
    if (upath.dirname(dirpath) === dirpath) {
      throw new Error(`The package ${packageName} is not installed in ${fromDirpath} or a directory above it.`)
    }
  }
}
