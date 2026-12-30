import upath from 'upath'

/**
 * The directories that a removed worktree left behind: fewer than two entries, and either not a worktree of git or one that
 * git lists as prunable. A worktree being made has the directory before its files, so a live one is never among them.
 */
export function findLeftoverWorktreeDirectories(
  /** The directories of the worktrees, each with the number of its entries. */
  directories: readonly { path: string; entryCount: number }[],
  /** The output of `git worktree list --porcelain`. */
  porcelain: string
): string[] {
  const live = new Set<string>()
  for (const block of porcelain.split(/\r?\n\r?\n/)) {
    const lines = block.split(/\r?\n/)
    const worktree = lines.find((line) => {
      return line.startsWith('worktree ')
    })
    if (
      worktree &&
      !lines.some((line) => {
        return line.startsWith('prunable')
      })
    ) {
      live.add(normalized(worktree.slice('worktree '.length)))
    }
  }
  return directories
    .filter((directory) => {
      return directory.entryCount < 2 && !live.has(normalized(directory.path))
    })
    .map((directory) => {
      return directory.path
    })
}

// Lower case, so that a path written in another case is still the same: a
// worktree kept by mistake costs nothing
function normalized(path: string): string {
  return upath.normalize(path).toLowerCase()
}
