import { AppBuiltFile } from './AppBuiltFile'
import { BuiltPackageFile } from './BuiltPackageFile'

/**
 * Every file that the build of an app writes to its dist folder, as paths in dist: the bundle, its source map, the
 * file that the bin of the package points to (`AppBuiltFile`), the package.json and README.md (`BuiltPackageFile`),
 * and the files of the app's folder that are published as they are.
 *
 * @param dirname - The name of the app's folder, which is the name of its bin.
 * @param copy - The files of the app's folder that are published as they are.
 */
export function getAppBuiltFiles(dirname: string, copy: string[] = []): string[] {
  return [
    AppBuiltFile.bundle(dirname),
    AppBuiltFile.sourceMap(dirname),
    AppBuiltFile.bin(dirname),
    BuiltPackageFile.packageJson,
    BuiltPackageFile.readme,
    ...copy,
  ]
}
