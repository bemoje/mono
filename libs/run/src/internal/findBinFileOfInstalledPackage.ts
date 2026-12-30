import fs from 'node:fs'
import path from 'node:path'

/**
 * The bin file of an installed package, as an absolute path: the file that the bin field of the package's
 * package.json names. The package is looked for in the node_modules of the directory, then of each directory above it, as
 * node looks for it.
 *
 * @throws If the package is not installed there, or names no such bin.
 */
export function findBinFileOfInstalledPackage(
  packageName: string,
  binName: string,
  fromDirectory: string
): string {
  // Node's own lookup of a package's package.json, by hand:
  // `require.resolve('<name>/package.json')` throws for a package whose
  // `exports` does not name its package.json, as those of knip and
  // dependency-cruiser do, and node's own finder of a package.json is not
  // stable yet in Node 24.
  for (let directory = path.resolve(fromDirectory); ; directory = path.dirname(directory)) {
    const packageDirectory = path.join(directory, 'node_modules', packageName)
    const packageJsonPath = path.join(packageDirectory, 'package.json')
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
      return path.join(packageDirectory, file)
    }
    if (path.dirname(directory) === directory) {
      throw new Error(`The package ${packageName} is not installed in ${fromDirectory} or a directory above it.`)
    }
  }
}
