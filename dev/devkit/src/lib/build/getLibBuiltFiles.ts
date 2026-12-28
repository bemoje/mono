import type { PackageJson } from 'type-fest'
import { getLibEntries } from '../../repo/exports/getLibEntries'
import repo from '../../../../../repo.config.ts'

/**
 * The files that the build of a lib writes to its dist folder under a name known before it runs, as paths in dist: the
 * package.json and README.md that are published, and of each entry (`getLibEntries`) the code, its declaration file and
 * its source map, which holds the source it maps to. The files in lib/ that entries share are named by a hash of what
 * they hold, and are not listed. Everything in lib/ is published.
 */
export function getLibBuiltFiles(packageJson: PackageJson): string[] {
  return [
    repo.workspace.packageJson,
    repo.workspace.readme,
    ...getLibEntries(packageJson).flatMap(({ code, types, sourceMap }) => {
      return [code, types, sourceMap]
    }),
  ]
}
