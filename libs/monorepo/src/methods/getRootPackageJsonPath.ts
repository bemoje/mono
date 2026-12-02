import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import pathe from 'pathe'

/**
 * Gets the absolute path to the repository's package.json file.
 */
export function getRootPackageJsonPath(): string {
  return pathe.join(getRepoRootDirpath(), 'package.json')
}
