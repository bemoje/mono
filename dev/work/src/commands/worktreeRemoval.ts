import type { RunGit } from '../git/runGit'
import fs from 'node:fs'
import { removeLeftoverWorktreeDirectories } from '@bemoje/devkit/src/lib/cleanup/removeLeftoverWorktreeDirectories'
import { removeWorktree } from '../git/worktrees'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'
import { worktreePathOf } from '../git/worktrees'

/** What a worktree is removed with. */
export type RemovalHow = {
  readonly run: RunGit
  /** Removes what git leaves of the directories of removed worktrees, or throws. */
  readonly removeLeftovers: () => Promise<void>
  /** Tells the reader something, in a line. */
  readonly say: (line: string) => void
}

/** Git itself, the cleanup of the repo, and the terminal. */
export const REAL_REMOVAL_HOW: Readonly<RemovalHow> = {
  run: runGit,
  removeLeftovers: async () => {
    const failures: string[] = []
    await removeLeftoverWorktreeDirectories(({ path, error }) => {
      if (error) {
        failures.push(`${path}: ${error}`)
      }
    })
    if (failures.length > 0) {
      throw new Error(failures.join('; '))
    }
  },
  say: (line) => {
    console.log(line)
  },
}

/**
 * Removes the worktree of a work, never forced, and what git leaves of its directory. What cannot be deleted of that is
 * only said: the next gate tries again.
 *
 * @throws When git refuses to remove the worktree.
 */
export async function removeWorktreeAndLeftovers(
  mainCheckout: string,
  handle: string,
  how: RemovalHow
): Promise<void> {
  removeWorktree(mainCheckout, handle, how.run)
  try {
    await how.removeLeftovers()
  } catch (error) {
    how.say(`Not all that removed worktrees left could be deleted: ${toError(error).message}`)
  }
  const worktree = worktreePathOf(mainCheckout, handle)
  if (fs.existsSync(worktree)) {
    how.say(`${worktree} is no worktree any more, and its directory is still there: a program may have it open`)
  }
}
