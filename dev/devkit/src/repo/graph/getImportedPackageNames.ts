import repo from '../../../../../repo.config.ts'
import { cruiseImports } from './cruiseImports'
import { enhancedResolveOptionsFor } from './enhancedResolveOptionsFor'
import { getDependencyName } from '../packages/getDependencyName'
import upath from 'upath'

/**
 * Lists the names of the packages that the given files import, sorted, using dependency-cruiser: every `import`,
 * `import()`, `require()` and type import of a package, in the files and in the files they import by relative path.
 * The modules of node are left out. A package is named whether it is installed or not.
 *
 * Unlike the dependency graph of the repo it also reads built files (a 'dist' directory, declaration files), so it
 * tells what a published package has to list as its dependencies.
 */
export async function getImportedPackageNames(
  /** Relative paths are resolved against the base directory. */
  filepaths: readonly string[],
  baseDir: string = process.cwd()
): Promise<string[]> {
  if (!filepaths.length) {
    return []
  }
  const base = upath.resolve(baseDir)

  const modules = await cruiseImports({
    entries: filepaths.map((filepath) => {
      return upath.relative(base, upath.resolve(base, filepath))
    }),
    options: {
      baseDir: base,
      // A declaration file imports types only, and those count
      tsPreCompilationDeps: true,
      doNotFollow: { path: [`${repo.root.nodeModules}/`] },
      // A package that node_modules links to a directory outside it (a
      // workspace, as yarn installs it) is in node_modules too: it is not
      // followed
      preserveSymlinks: true,
      enhancedResolveOptions: enhancedResolveOptionsFor('node'),
    },
  })

  const names = new Set<string>()
  for (const { dependencies } of modules) {
    for (const { module: specifier, coreModule } of dependencies) {
      const isPath = specifier.startsWith('.') || upath.isAbsolute(specifier)
      if (!coreModule && !isPath) {
        names.add(getDependencyName(specifier))
      }
    }
  }
  return [...names].sort()
}
