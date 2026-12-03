import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * The description of a package as the package.json of its installed copy in the root node_modules has it. Nothing
 * is asked of npm, so it works offline.
 *
 * @throws {Error} If the package is not installed there.
 */
export function getInstalledPackageDescription(name: string, root: string): string {
  const filepath = upath.join(root, RepoFolder.nodeModules, name, BuiltPackageFile.packageJson)
  if (!fs.existsSync(filepath)) {
    throw new Error(`${name} is not installed in ${upath.join(root, RepoFolder.nodeModules)}`)
  }
  return String(fs.readJsonSync(filepath).description ?? '')
    .split('\n')[0]
    .trim()
}
