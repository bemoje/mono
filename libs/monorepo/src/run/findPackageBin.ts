import { BuiltPackageFile } from '../build/BuiltPackageFile'
import { NODE_MODULES } from '../internal/NODE_MODULES'
import fs from 'fs-extra'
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
  // Node's own lookup of node_modules/<name>/package.json, by hand: `require.resolve('<name>/package.json')` throws for
  // a package whose `exports` does not name its package.json, as those of knip and dependency-cruiser do, and
  // `module.findPackageJSON` is not stable yet in Node 24. libs/eslint does the same in findWorkspacePackage.
  for (let dirpath = upath.resolve(fromDirpath); ; dirpath = upath.dirname(dirpath)) {
    const packageDirpath = upath.join(dirpath, NODE_MODULES, packageName)
    const packageJsonPath = upath.join(packageDirpath, BuiltPackageFile.packageJson)
    if (fs.existsSync(packageJsonPath)) {
      const { bin } = fs.readJsonSync(packageJsonPath) as { bin?: string | Record<string, string> }
      // A bin that is a string is named after the package, without its scope
      const file =
        typeof bin === 'string' ? (binName === packageName.split('/').at(-1) ? bin : undefined) : bin?.[binName]
      if (!file) {
        throw new Error(`The package ${packageName} has no bin named ${binName}.`)
      }
      return upath.join(packageDirpath, file)
    }
    if (upath.dirname(dirpath) === dirpath) {
      throw new Error(`The package ${packageName} is not installed in ${fromDirpath} or a directory above it.`)
    }
  }
}
