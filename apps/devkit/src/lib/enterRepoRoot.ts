import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'

/**
 * Makes the root of the repo that the current working directory is in the current working directory, and returns it.
 * The commands read and write by paths from the repo root, so they do the same wherever in the repo they are started.
 *
 * Outside a repo it changes nothing and returns undefined.
 */
export function enterRepoRoot(): string | undefined {
  let root: string
  try {
    root = getRepoRootDirpath()
  } catch {
    return undefined
  }
  process.chdir(root)
  return root
}
