import repo from '../../../repo.config.ts'

/**
 * Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that
 * are published, the code in lib/ (ESM only, with its declaration file), and the source map of the code, which holds
 * the source it maps to (`libBuild` of repo.config.ts). Everything in lib/ is published.
 */
export function getLibBuiltFiles(): string[] {
  return [
    repo.workspace.packageJson,
    repo.workspace.readme,
    repo.libBuild.code,
    repo.libBuild.types,
    repo.libBuild.sourceMap,
  ]
}
