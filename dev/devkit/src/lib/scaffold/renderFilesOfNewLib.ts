import repo from '../../../../../repo.config.ts'
import { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { getLibsScope } from './getLibsScope'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { renderIndexTsOfNewLib } from './renderIndexTsOfNewLib'
import { renderJson } from './renderJson'
import { renderPackageJsonOfNewLib } from './renderPackageJsonOfNewLib'
import { renderReadmeOfNewLib } from './renderReadmeOfNewLib'
import { renderTsconfigJsonOfNewLib } from './renderTsconfigJsonOfNewLib'
import { renderTsupConfigOfNewLib } from './renderTsupConfigOfNewLib'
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
