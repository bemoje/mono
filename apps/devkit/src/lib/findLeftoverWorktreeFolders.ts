import upath from 'upath'

/**
 * The folders that a removed worktree left behind: fewer than two entries, and either not a worktree of git or one that
 * git lists as prunable. A worktree being made has the folder before its files, so a live one is never among them.
 *
 * @param folders - The folders under `.claude/worktrees/`, with the number of their entries.
 * @param porcelain - The output of `git worktree list --porcelain`.
 */
export function findLeftoverWorktreeFolders(
  folders: readonly { path: string; entryCount: number }[],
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
  return folders
    .filter((folder) => {
      return folder.entryCount < 2 && !live.has(normalized(folder.path))
    })
    .map((folder) => {
      return folder.path
    })
}

/** Lower case, so that a path written in another case is still the same: a worktree kept by mistake costs nothing. */
function normalized(path: string): string {
  return upath.normalize(path).toLowerCase()
}
