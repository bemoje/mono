import fs from 'node:fs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'

/**
 * Makes the root of the repo that the current working directory is in the current working directory, and returns it.
 * The commands read and write by paths from the repo root, so they do the same wherever in the repo they are started.
 *
 * The root is entered as it is written on disk: vitest started in a directory written in another case (`c:/` for
 * `C:/`, as VS Code starts a terminal) loads itself twice, and no test runs.
 *
 * Outside a repo it changes nothing and returns undefined.
 */
export function enterRepoRoot(): string | undefined {
  let root: string
  try {
    root = upath.toUnix(fs.realpathSync.native(getRepoRootDirpath()))
  } catch {
    return undefined
  }
  process.chdir(root)
  return root
}
