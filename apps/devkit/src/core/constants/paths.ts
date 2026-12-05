import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'

// A path in the repo root is asked for when a command needs it, not when devkit starts: outside a repo there is no
// root, and `--help` works there all the same.

/** The template of the root README.md that the task readme renders, as a path from the repo root. */
export const readmeTemplateFilepath = 'docs/readmeTemplate.md'

/**
 * The path of the tsconfig.paths.json file in the repo root, which holds the `paths` of the workspaces: the root
 * tsconfig.json extends it, and create-libs-workspace adds the path of a new lib to it.
 */
export function getTsconfigBasePathsJsonPath(): string {
  return upath.join(getRepoRootDirpath(), 'tsconfig.paths.json')
}
