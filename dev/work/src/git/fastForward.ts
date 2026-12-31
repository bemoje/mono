import { isFileSystemError } from '../fileSystemError'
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
// What git takes before it changes a file, and names when another git has it
const INDEX_LOCK = 'index.lock'

// A fast-forward, as the checkout is before it
type FastForward = {
  readonly checkout: string
  readonly head: string
  readonly commit: string
  // The files it adds, which HEAD lacks
  readonly added: readonly string[]
  // The files it changes, adds or deletes that are as HEAD has them: what is
  // different in them after it is of it
  readonly clean: readonly string[]
  // The directories it makes, the innermost first
  readonly newDirectories: readonly string[]
}

/**
 * Brings the branch a checkout is on to `commit`, by a fast-forward only: no merge commit, nothing stashed, and an edit
 * in the checkout stays as it is, one of a file git ignores too.
 *
 * Git may fail half way, when another program holds a file open: the branch has not moved, yet some files are written.
 * Those are put back, but for one that was changed before, or whose content is not the commit's: someone else's.
 *
 * @throws When git refuses, in its words, naming what could not be put back. The branch has not moved.
 */
export function fastForward(checkout: string, commit: string, run: RunGit): void {
  const planned = plan(checkout, commit, run)
  try {
    run(['merge', '--ff-only', '--no-autostash', '--no-overwrite-ignore', commit], checkout)
  } catch (error) {
    const words = wordsOfFailure(error)
    // Else another git is at work in the checkout, and what changes is its own
    const isBegun = !words.includes(INDEX_LOCK) && commitOf('HEAD', checkout, run) === planned.head
    const left = isBegun ? undo(planned, run) : []
    const notPutBack = left.length > 0 ? `\nChanged meanwhile, and left as they are: ${left.join(', ')}` : ''
    throw new Error(`${words}${notPutBack}`, { cause: error })
  }
}

function plan(checkout: string, commit: string, run: RunGit): FastForward {
  const head = commitOf('HEAD', checkout, run)
  const added = filesBetween([head, commit], ['--diff-filter=A'], { checkout, run })
  const changed = new Set([...changedFilesIn(checkout, run), ...filesThere(checkout, added)])
  const clean = filesBetween([head, commit], [], { checkout, run }).filter((file) => {
    return !changed.has(file)
  })
  return { checkout, head, commit, added, clean, newDirectories: missingDirectoriesOf(checkout, added) }
}

function filesBetween(
  commits: readonly [string, string],
  options: readonly string[],
  { checkout, run }: { readonly checkout: string; readonly run: RunGit }
): string[] {
  const args = ['diff-tree', '-r', '-z', '--name-only', '--no-renames', ...options, ...commits, '--']
  return run(args, checkout).split('\0').filter(Boolean)
}

// The files changed, staged or not tracked, a renamed one as its two
function changedFilesIn(checkout: string, run: RunGit): string[] {
  return run(['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames'], checkout)
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      return entry.slice(STATUS_LENGTH)
    })
}

function filesThere(checkout: string, files: readonly string[]): string[] {
  return files.filter((file) => {
    return isThere(path.join(checkout, file))
  })
}

function isThere(file: string): boolean {
  return fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined
}

function missingDirectoriesOf(checkout: string, files: readonly string[]): string[] {
  const directories = new Set(files.flatMap(directoriesAbove))
  return [...directories]
    .filter((directory) => {
      return !isThere(path.join(checkout, directory))
    })
    .toSorted((one, other) => {
      return other.length - one.length
    })
}

function directoriesAbove(file: string): string[] {
  const parent = path.posix.dirname(file)
  return parent === '.' ? [] : [parent, ...directoriesAbove(parent)]
}

// Gives the files it did not put back
function undo(planned: FastForward, run: RunGit): string[] {
  const { checkout, added, clean, newDirectories } = planned
  // A file git ignores is in no status
  const changed = new Set([...changedFilesIn(checkout, run), ...filesThere(checkout, added)])
  const left = clean.filter((file) => {
    return changed.has(file) && !isPutBack(planned, file, run)
  })
  removeEmpty(checkout, newDirectories)
  return left
}

function isPutBack(planned: FastForward, file: string, run: RunGit): boolean {
  try {
    if (!isOfCommit(planned, file, run)) {
      return false
    }
    putBack(planned, file, run)
    return true
  } catch {
    // Whatever keeps it from being put back, it is named beside why git failed
    return false
  }
}

// Whether a file has what the commit gives it, or is gone: git deletes a file
// before it writes it anew
function isOfCommit({ checkout, commit }: FastForward, file: string, run: RunGit): boolean {
  const content = contentNow(checkout, file, run)
  return content === undefined || content === contentIn(commit, { checkout, file }, run)
}

function putBack({ checkout, head, added }: FastForward, file: string, run: RunGit): void {
  if (added.includes(file)) {
    fs.rmSync(resolveRemovable(checkout, file), { force: true })
    run(['--literal-pathspecs', 'rm', '--cached', '--quiet', '--ignore-unmatch', '--', file], checkout)
  } else {
    run(['--literal-pathspecs', 'restore', `--source=${head}`, '--staged', '--worktree', '--', file], checkout)
  }
}

function removeEmpty(checkout: string, directories: readonly string[]): void {
  for (const directory of directories) {
    try {
      fs.rmdirSync(resolveRemovable(checkout, directory))
    } catch (error) {
      // Never made, or something else is in it
      if (!isFileSystemError(error)) {
        throw toError(error)
      }
    }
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
