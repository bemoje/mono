import type { Commit } from './commits'
import type { DiffedFile } from '../git/changedFiles'
import type { GitInDirectory } from '../git/changedFiles'
import type { RunGit } from '../git/runGit'
import type { SiteFile } from '../server/siteTypes'
import type { WorkOrTask } from './workOrTask'
import { DEV_REF } from '../git/branches'
import { ORIGIN_DEV_REF } from '../git/branches'
import { countLines } from '../git/changedFiles'
import { diffedFilesOf } from '../git/changedFiles'
import fs from 'node:fs'
import { gitIn } from '../git/changedFiles'
import path from 'node:path'
import { secretFileReason } from './paperJudging'
import { uncommittedFiles } from '../git/changedFiles'
import { worktreePathOf } from '../git/worktrees'

// The most commits or paths one call of git is given: its command line is
// bounded
const COMMITS_PER_CALL = 200
const PATHS_PER_CALL = 100
// What parts the commits in what the log prints
const COMMIT_MARK = '\u0001'
const DIFF_ARGS = ['--raw', '--numstat', '-z', '--no-renames'] as const

// What a commit changed never changes, so one that was read is kept
const changesOfCommit = new Map<string, readonly DiffedFile[]>()

/**
 * What the worktree of a work differs in from the commit it has in common with dev, committed or not, and what git does
 * not track yet, by path. No file of secrets is among them.
 */
export function filesOfWorktree(mainCheckout: string, handle: string, run: RunGit): SiteFile[] {
  const worktree = worktreePathOf(mainCheckout, handle)
  const git = gitIn(worktree, run)
  const base = forkPointOf(git)
  const { uncommitted, untracked } = uncommittedFiles(git)
  const files = new Map(
    diffedFilesOf(git(['diff', ...DIFF_ARGS, base, 'HEAD', '--'])).map((diffed) => {
      return [diffed.path, workFileOf(diffed, true)]
    })
  )
  // Only the files git names as not committed are looked at again: the commits
  // are compared with no look at the worktree, which the status has had
  const edited = [...uncommitted].filter((file) => {
    return !untracked.includes(file)
  })
  for (const file of edited) {
    files.delete(file)
  }
  for (let at = 0; at < edited.length; at += PATHS_PER_CALL) {
    const paths = edited.slice(at, at + PATHS_PER_CALL)
    for (const diffed of diffedFilesOf(git(['diff', ...DIFF_ARGS, base, '--', ...paths]))) {
      files.set(diffed.path, workFileOf(diffed, false))
    }
  }
  for (const file of untracked) {
    const plus = countLines(path.join(worktree, file))
    const known = files.get(file)
    files.set(
      file,
      known ? { ...known, isCommitted: false } : { path: file, state: 'added', plus, minus: 0, isCommitted: false }
    )
  }
  return shownByPath([...files.values()])
}

function workFileOf({ path: file, letter, plus, minus }: DiffedFile, isCommitted: boolean): SiteFile {
  return { path: file, state: stateOfLetter(letter), plus, minus, isCommitted }
}

// The commit the worktree has in common with dev and, when the origin has one,
// its dev: one that merged the origin's dev has none of the files of others
function forkPointOf(git: GitInDirectory): string {
  try {
    return git(['merge-base', 'HEAD', DEV_REF, ORIGIN_DEV_REF]).trim()
  } catch {
    // No dev of the origin
    return git(['merge-base', 'HEAD', DEV_REF]).trim()
  }
}

/**
 * Reads what each of the commits changed, those not read before, in as few calls of git as they fit in: so the files of
 * several works cost one.
 *
 * @throws When git does not have a commit.
 */
export function readCommitChanges(commits: readonly Commit[], mainCheckout: string, run: RunGit): void {
  const unread = commits.filter((commit) => {
    return !commit.merge && !changesOfCommit.has(commit.sha)
  })
  for (let at = 0; at < unread.length; at += COMMITS_PER_CALL) {
    const shas = unread.slice(at, at + COMMITS_PER_CALL).map((commit) => {
      return commit.sha
    })
    const args = ['log', '--no-walk=unsorted', ...DIFF_ARGS, `--format=%x01%H`, ...shas, '--']
    for (const record of gitIn(mainCheckout, run)(args).split(COMMIT_MARK).slice(1)) {
      const [sha = ''] = record.split('\0')
      changesOfCommit.set(sha.trim(), diffedFilesOf(record))
    }
  }
}

/**
 * The files the commits changed, merges left out, by path, the lines of each added up. One the first commit that has it
 * made is added, one the last removed is deleted, one both made and removed is not among them. No file of secrets is.
 *
 * @throws When git does not have a commit.
 */
export function filesOfCommitsWithCounts(
  /** Newest first. */
  commits: readonly Commit[],
  mainCheckout: string,
  run: RunGit
): SiteFile[] {
  readCommitChanges(commits, mainCheckout, run)
  const changes = new Map<string, DiffedFile[]>()
  for (const commit of commits.toReversed()) {
    for (const file of commit.merge ? [] : (changesOfCommit.get(commit.sha) ?? [])) {
      changes.set(file.path, [...(changes.get(file.path) ?? []), file])
    }
  }
  return shownByPath(
    [...changes].flatMap(([file, ofFile]) => {
      return fileOfChanges(file, ofFile)
    })
  )
}

/** The files of a work or task: of an open work with its worktree, from that; else from its commits. */
export function filesOfWorkOrTask(
  mainCheckout: string,
  of: { readonly item: WorkOrTask; readonly commits: readonly Commit[] },
  run: RunGit
): SiteFile[] {
  return filesInWorktreeOf(mainCheckout, of.item, run) ?? filesOfCommitsWithCounts(of.commits, mainCheckout, run)
}

/** The files of the worktree of an open work; none for another, or when git cannot say. */
export function filesInWorktreeOf(mainCheckout: string, item: WorkOrTask, run: RunGit): SiteFile[] | undefined {
  if (!hasWorktreeToRead(mainCheckout, item)) {
    return undefined
  }
  try {
    return filesOfWorktree(mainCheckout, item.handle, run)
  } catch {
    // Its commits say what it did
    return undefined
  }
}

/** Whether the files of a work or task are those of its worktree: an open work whose worktree is there. */
export function hasWorktreeToRead(mainCheckout: string, item: WorkOrTask): boolean {
  const worktree = worktreePathOf(mainCheckout, item.handle)
  return item.kind === 'work' && !item.closed && fs.existsSync(path.join(worktree, '.git'))
}

// None for one made and removed again
function fileOfChanges(file: string, changes: readonly DiffedFile[]): SiteFile[] {
  const isMade = changes[0]?.letter === 'A'
  const isGone = changes.at(-1)?.letter === 'D'
  if (isMade && isGone) {
    return []
  }
  const state = isMade ? 'added' : isGone ? 'deleted' : 'changed'
  const plus = changes.reduce((sum, change) => {
    return sum + change.plus
  }, 0)
  const minus = changes.reduce((sum, change) => {
    return sum + change.minus
  }, 0)
  return [{ path: file, state, plus, minus, isCommitted: true }]
}

function stateOfLetter(letter: string): SiteFile['state'] {
  if (letter === 'A') {
    return 'added'
  }
  return letter === 'D' ? 'deleted' : 'changed'
}

function shownByPath(files: readonly SiteFile[]): SiteFile[] {
  return files
    .filter((file) => {
      return secretFileReason(file.path) === undefined
    })
    .toSorted((one, other) => {
      return one.path.localeCompare(other.path)
    })
}
