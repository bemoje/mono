import { getRepoRootDirpath } from '../../lib/getRepoRootDirpath'
import upath from 'upath'

// repo dirpaths
export const repoRootPath = getRepoRootDirpath()

// repo basenames
const repoRootPackageJsonBasename = 'package.json'
export const tsconfigBaseJsonBasename = 'tsconfig.json'
const tsconfigBasePathsJsonBasename = 'tsconfig.paths.json'

// repo filepaths
export const repoRootPackageJsonPath = upath.join(repoRootPath, repoRootPackageJsonBasename)
// const tsconfigBaseJsonPath = upath.join(repoRootPath, tsconfigBaseJsonBasename)
export const tsconfigBasePathsJsonPath = upath.join(repoRootPath, tsconfigBasePathsJsonBasename)
