import repo from '../../../repo.config.ts'
import { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getLibsScope } from './internal/getLibsScope'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { renderIndexTsOfNewLib } from './internal/renderIndexTsOfNewLib'
import { renderJson } from './internal/renderJson'
import { renderPackageJsonOfNewLib } from './internal/renderPackageJsonOfNewLib'
import { renderReadmeOfNewLib } from './internal/renderReadmeOfNewLib'
import { renderTsconfigJsonOfNewLib } from './internal/renderTsconfigJsonOfNewLib'
import { renderTsupConfigOfNewLib } from './internal/renderTsupConfigOfNewLib'
import upath from 'upath'

/**
 * The files of a new lib in the libs folder, each by its path from the repo root, and tsconfig.paths.json with the path
 * of the lib in it. The lib is named as it is published: in the scope of the libs that are there (`getLibsScope`).
 */
export function renderFilesOfNewLib(dirname: string): { name: string; files: [string, string][] } {
  const name = `${getLibsScope()}/${dirname}`
  const lib = new Workspace({
    path: upath.join(repo.kinds.lib, dirname),
    root: getRepoRootDirpath(),
    packageJson: { name },
  })
  const indexTsPath = upath.join(lib.srcDir, repo.workspace.entry.lib)
  const tsconfigPathsJson = fs.readJsonSync(repo.paths.tsconfigPaths)
  tsconfigPathsJson.compilerOptions.paths[name] = [`./${indexTsPath}`]
  return {
    name,
    files: [
      [repo.paths.tsconfigPaths, renderJson(tsconfigPathsJson)],
      [upath.join(lib.path, repo.workspace.tsupConfig), renderTsupConfigOfNewLib()],
      [lib.packageJsonPath, renderPackageJsonOfNewLib(name, fs.readJsonSync(repo.paths.packageJson))],
      [upath.join(lib.path, repo.workspace.readme), renderReadmeOfNewLib(name)],
      [upath.join(lib.path, repo.workspace.tsconfig), renderTsconfigJsonOfNewLib()],
      [indexTsPath, renderIndexTsOfNewLib()],
    ],
  }
}
