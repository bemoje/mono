import type { PackageJson } from '@bemoje/types/PackageJson'
import { getLibSideEffectEntries } from '../../repo/exports/getLibSideEffectEntries'
import repo from '../../../../../repo.config.ts'

/**
 * Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that
 * are published, the code in lib/ (ESM only, with its declaration file), and the source map of the code, which holds
 * the source it maps to (`libBuild` of repo.config.ts), and the same three of each side-effect entry
 * (`getLibSideEffectEntries`). Everything in lib/ is published.
 */
export function getLibBuiltFiles(packageJson: PackageJson): string[] {
  return [
    repo.workspace.packageJson,
    repo.workspace.readme,
    repo.libBuild.code,
    repo.libBuild.types,
    repo.libBuild.sourceMap,
    ...getLibSideEffectEntries(packageJson).flatMap(({ code, types, sourceMap }) => {
      return [code, types, sourceMap]
    }),
  ]
}
