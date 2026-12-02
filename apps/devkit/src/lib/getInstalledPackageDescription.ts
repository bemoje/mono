import fs from 'fs-extra'
import pathe from 'pathe'

/**
 * The description of a package as the package.json of its installed copy in the root node_modules has it. Nothing
 * is asked of npm, so it works offline.
 *
 * @throws {Error} If the package is not installed there.
 */
export function getInstalledPackageDescription(name: string, root: string): string {
  const filepath = pathe.join(root, 'node_modules', name, 'package.json')
  if (!fs.existsSync(filepath)) {
    throw new Error(`${name} is not installed in ${pathe.join(root, 'node_modules')}`)
  }
  return String(fs.readJsonSync(filepath).description ?? '')
    .split('\n')[0]
    .trim()
}
