import { BuiltPackageFile } from './BuiltPackageFile'
import { LibBuiltFile } from './LibBuiltFile'

/**
 * Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that
 * are published (`BuiltPackageFile`), the code in lib/ (ESM only, with its declaration file), and the source map of
 * the code, which holds the source it maps to (`LibBuiltFile`). Everything in lib/ is published.
 */
export function getLibBuiltFiles(): string[] {
  return [
    BuiltPackageFile.packageJson,
    BuiltPackageFile.readme,
    LibBuiltFile.code,
    LibBuiltFile.types,
    LibBuiltFile.sourceMap,
  ]
}
