import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import upath from 'upath'

/**
 * Reads the 'compilerOptions.paths' of the tsconfig.paths.json file in the repo root.
 * Returns an empty object if the file does not exist.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getTsconfigPaths(root: string = getRepoRootDirpath()): Record<string, string[]> {
  const filepath = upath.join(root, 'tsconfig.paths.json')
  if (!fs.existsSync(filepath)) {
    return {}
  }
  return fs.readJsonSync(filepath).compilerOptions?.paths ?? {}
}
