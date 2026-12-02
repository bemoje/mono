import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import pathe from 'pathe'

// A path in the repo root is asked for when a command needs it, not when devkit starts: outside a repo there is no
// root, and `--help` works there all the same.

export const tsconfigBaseJsonBasename = 'tsconfig.json'

/**
 * The path of the tsconfig.paths.json file in the repo root.
 */
export function getTsconfigBasePathsJsonPath(): string {
  return pathe.join(getRepoRootDirpath(), 'tsconfig.paths.json')
}
