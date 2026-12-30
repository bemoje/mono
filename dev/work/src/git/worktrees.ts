import type { RunGit } from './runGit'
import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'
import { DEV_REF } from './branches'
import { hasBranch } from './branches'
import fs from 'node:fs'
import { isSamePath } from '../isSamePath'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/** What git was stopped in the middle of. */
export type Unfinished = 'rebase' | 'merge'

/** A checkout of the repository, as git lists it. */
export type Worktree = {
  readonly path: string
  /** None when it is on no branch. */
  readonly branch?: string
}

const WORKTREE_LINE_PATTERN = /^worktree (.+)$/m
const WORKTREE_BRANCH_LINE_PATTERN = /^branch refs\/heads\/(.+)$/m
// What git keeps while it is in the middle of each
const UNFINISHED_MARKS: readonly { readonly name: string; readonly is: Unfinished }[] = [
  { name: 'rebase-merge', is: 'rebase' },
  { name: 'rebase-apply', is: 'rebase' },
  { name: 'MERGE_HEAD', is: 'merge' },
]
// Of a line of a short status: two letters and a space
const STATUS_LENGTH = 3

/** Where the worktree of a work is, whether or not it is there: absolute. */
export function worktreePathOf(mainCheckout: string, handle: string): string {
  return path.join(mainCheckout, WORK_APP_DIRECTORIES.worktrees, handle)
}

/** Whether a work has a worktree to work in: git knows it, and its directory is there. */
export function isWorktree(mainCheckout: string, handle: string, run: RunGit): boolean {
  return isListed(mainCheckout, handle, run) && fs.existsSync(worktreePathOf(mainCheckout, handle))
}

function isListed(mainCheckout: string, handle: string, run: RunGit): boolean {
  return listWorktrees(mainCheckout, run).some((worktree) => {
    return isSamePath(worktree.path, worktreePathOf(mainCheckout, handle))
  })
}

/** Every worktree git knows, the main checkout among them, also one whose directory is gone. */
export function listWorktrees(checkout: string, run: RunGit): Worktree[] {
  const listed = run(['worktree', 'list', '--porcelain'], checkout).replaceAll('\r\n', '\n')
  return listed.split('\n\n').flatMap((lines) => {
    const path = WORKTREE_LINE_PATTERN.exec(lines)?.[1]
    const branch = WORKTREE_BRANCH_LINE_PATTERN.exec(lines)?.[1]
    return path === undefined ? [] : [{ path, ...(branch === undefined ? {} : { branch }) }]
  })
}

/**
 * Makes the worktree of a work, on a new branch of its handle, from the local dev.
 *
 * @throws When a branch or a directory of that name is there already, or git fails.
 */
export function addWorktree(mainCheckout: string, handle: string, run: RunGit): void {
  const worktree = worktreePathOf(mainCheckout, handle)
  if (hasBranch(mainCheckout, handle, run) || fs.existsSync(worktree)) {
    throw new Error(`a branch or a worktree ${handle} is there already`)
  }
  run(['worktree', 'add', '--no-track', '-b', handle, worktree, DEV_REF], mainCheckout)
}

/**
 * Removes the worktree of a work, never forced; nothing when git knows none. Git may take it off its list and yet fail
 * to delete all of its directory: that is no failure here.
 *
 * @throws When git refuses, as for a file that is changed or not tracked.
 */
export function removeWorktree(mainCheckout: string, handle: string, run: RunGit): void {
  if (!isListed(mainCheckout, handle, run)) {
    return
  }
  try {
    run(['worktree', 'remove', worktreePathOf(mainCheckout, handle)], mainCheckout)
  } catch (error) {
    if (isListed(mainCheckout, handle, run)) {
      throw toError(error)
    }
  }
}

/**
 * Deletes the branch of a work, never forced; nothing when it has none.
 *
 * @throws When git refuses, as when dev lacks a commit of it.
 */
export function deleteBranch(mainCheckout: string, handle: string, run: RunGit): void {
  if (!hasBranch(mainCheckout, handle, run)) {
    return
  }
  // Git asks whether the upstream has its commits, and of a branch with none
  // the branch the main checkout is on, whichever that is
  run(['branch', `--set-upstream-to=${DEV_REF}`, handle], mainCheckout)
  run(['branch', '-d', handle], mainCheckout)
}

/** What git was stopped in the middle of in a checkout; none when nothing is unfinished. */
export function unfinishedIn(checkout: string, run: RunGit): Unfinished | undefined {
  return UNFINISHED_MARKS.find(({ name }) => {
    const mark = run(['rev-parse', '--path-format=absolute', '--git-path', name], checkout).trim()
    return fs.existsSync(mark)
  })?.is
}

/** The files of a checkout that are changed or not tracked, but for what git ignores. */
export function uncommittedFilesIn(checkout: string, run: RunGit): string[] {
  return run(['-c', 'core.quotepath=false', 'status', '--porcelain'], checkout)
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      return line.slice(STATUS_LENGTH)
    })
}

/** The files a stopped rebase or merge left in conflict. */
export function conflictedFilesIn(checkout: string, run: RunGit): string[] {
  return run(['-c', 'core.quotepath=false', 'diff', '--name-only', '--diff-filter=U'], checkout)
    .split(/\r?\n/)
    .filter(Boolean)
}
