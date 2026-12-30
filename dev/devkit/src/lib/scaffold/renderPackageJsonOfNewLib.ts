import repo from '../../../../../repo.config.ts'
import { renderJson } from './renderJson'

/** The index of a lib, as a path from its folder. */
const INDEX = `${repo.workspace.src}/${repo.workspace.entry.lib}`

/**
 * The package.json of a new lib. It is private: nothing builds or publishes it until "private" is taken out, and then
 * it is published under the name it has. It has no scripts: devkit builds and publishes it from the repo root.
 */
export function renderPackageJsonOfNewLib(
  libraryName: string,
  /** What the new lib takes over from the root: the package manager and the range of tsup. */
  root: { packageManager?: string; devDependencies: { tsup: string } }
): string {
  return renderJson({
    name: libraryName,
    version: '0.0.1',
    description: '',
    keywords: [],
    packageManager: root.packageManager,
    type: 'module',
    private: true,
    module: INDEX,
    sideEffects: false,
    publishConfig: { access: 'public' },
    dependencies: {},
    devDependencies: { tsup: root.devDependencies.tsup },
    exports: { '.': `./${INDEX}` },
  })
}
