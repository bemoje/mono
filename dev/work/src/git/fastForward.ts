import type { RunGit } from './runGit'
import { commitOf } from './branches'
import { exitCodeOfFailure } from './runFailure'
import fs from 'node:fs'
import path from 'node:path'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { toError } from '@bemoje/fn/toError'
import { wordsOfFailure } from './runFailure'

// Of a line of a short status: two letters and a space
const STATUS_LENGTH = 3
// Of what is in the place of a file and is none, as a directory: the content of
// no commit
const NOT_A_FILE = ''

/**
 * Brings the branch a checkout is on to `commit`, by a fast-forward only: no merge commit, nothing stashed, and an edit
 * in the checkout stays as it is.
 *
 * Git may fail half way, when another program holds a file open: the branch has not moved, yet some files are written.
 * Those are put back, but for one that was changed before, or whose content is not the commit's: someone else's.
 *
 * @throws When git refuses, in its words, naming what could not be put back. The branch has not moved.
 */
export function fastForward(checkout: string, commit: string, run: RunGit): void {
  const [head, changedBefore] = [commitOf('HEAD', checkout, run), changedPathsIn(checkout, run)]
  try {
    run(['merge', '--ff-only', '--no-autostash', commit], checkout)
  } catch (error) {
    const isMoved = commitOf('HEAD', checkout, run) !== head
    const left = isMoved ? [] : undoHalfMerge({ checkout, commit, changedBefore }, run)
    const notPutBack = left.length > 0 ? `\nChanged meanwhile, and left as they are: ${left.join(', ')}` : ''
    throw new Error(`${wordsOfFailure(error)}${notPutBack}`, { cause: error })
  }
}

// The files changed, staged or not tracked, a renamed one as its two
function changedPathsIn(checkout: string, run: RunGit): ReadonlySet<string> {
  const args = ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames']
  const paths = run(args, checkout)
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      return entry.slice(STATUS_LENGTH)
    })
  return new Set(paths)
}

type HalfMerge = {
  readonly checkout: string
  readonly commit: string
  readonly changedBefore: ReadonlySet<string>
}

// Gives the files it did not put back
function undoHalfMerge(half: HalfMerge, run: RunGit): string[] {
  return [...changedPathsIn(half.checkout, run)].filter((file) => {
    return !half.changedBefore.has(file) && !isPutBack(half, file, run)
  })
}

function isPutBack({ checkout, commit }: HalfMerge, file: string, run: RunGit): boolean {
  try {
    if (contentNow(checkout, file, run) !== contentIn(commit, { checkout, file }, run)) {
      return false
    }
    if (contentIn('HEAD', { checkout, file }, run) === undefined) {
      fs.rmSync(resolveRemovable(checkout, file))
    } else {
      run(['--literal-pathspecs', 'restore', '--source=HEAD', '--staged', '--worktree', '--', file], checkout)
    }
    return true
  } catch {
    // Whatever keeps it from being put back, it is named beside why git failed
    return false
  }
}

// The sha of a file as git would add it; none when it is not there
function contentNow(checkout: string, file: string, run: RunGit): string | undefined {
  const stats = fs.lstatSync(path.join(checkout, file), { throwIfNoEntry: false })
  if (!stats) {
    return undefined
  }
  return stats.isFile() ? run(['hash-object', '--', file], checkout).trim() : NOT_A_FILE
}

// The sha of a file in a commit; none when it is not in it
function contentIn(
  commit: string,
  { checkout, file }: { readonly checkout: string; readonly file: string },
  run: RunGit
): string | undefined {
  try {
    return run(['rev-parse', '--verify', '--quiet', `${commit}:${file}`], checkout).trim()
  } catch (error) {
    if (exitCodeOfFailure(error) === 1) {
      return undefined
    }
    throw toError(error)
  }
}
