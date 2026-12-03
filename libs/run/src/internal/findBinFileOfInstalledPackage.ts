import fs from 'node:fs'
import path from 'node:path'

/**
 * The bin file of an installed package, as an absolute path: the file that the `bin` of the package's package.json
 * names. The package is looked for in the node_modules of the folder, then of each folder above it, as node looks for
 * it.
 *
 * @throws {Error} If the package is not installed there, or names no such bin.
 */
export default function findBinFileOfInstalledPackage(
  packageName: string,
  binName: string,
  fromFolder: string
): string {
  // Node's own lookup of node_modules/<name>/package.json, by hand: `require.resolve('<name>/package.json')` throws for
  // a package whose `exports` does not name its package.json, as those of knip and dependency-cruiser do, and
  // `module.findPackageJSON` is not stable yet in Node 24.
  for (let folder = path.resolve(fromFolder); ; folder = path.dirname(folder)) {
    const packageFolder = path.join(folder, 'node_modules', packageName)
    const packageJsonPath = path.join(packageFolder, 'package.json')
    if (fs.existsSync(packageJsonPath)) {
      const { bin } = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
        bin?: string | Record<string, string>
      }
      // A bin that is a string is named after the package, without its scope
      const file =
        typeof bin === 'string' ? (binName === packageName.split('/').at(-1) ? bin : undefined) : bin?.[binName]
      if (!file) {
        throw new Error(`The package ${packageName} has no bin named ${binName}.`)
      }
      return path.join(packageFolder, file)
    }
    if (path.dirname(folder) === folder) {
      throw new Error(`The package ${packageName} is not installed in ${fromFolder} or a folder above it.`)
    }
  }
}
