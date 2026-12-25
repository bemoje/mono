import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runGit } from './runGit'
import upath from 'upath'

/**
 * The files that differ from the commit `base` in the working tree, sorted, as paths from the root: those git holds
 * (deleted ones too, a rename as its old and its new path) and the new ones it does not ignore.
 */
export async function getChangedFilesSince(base: string): Promise<string[]> {
  const cwd = getRepoRootDirpath()
  const [differing, untracked] = await Promise.all([
    runGit(['diff', '--name-only', '--no-renames', '--relative', base], { cwd }),
    runGit(['ls-files', '--others', '--exclude-standard'], { cwd }),
  ])
  const files = [...differing, ...untracked].map((file) => {
    return upath.normalizeSafe(file)
  })
  return [...new Set(files)].sort()
}
