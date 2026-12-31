import type { RunGit } from '../git/runGit'
import { STATE_DIRECTORY } from '../stateDirectory'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'
import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'

/** The most of a paper that is given; a larger one is opened from its path. */
export const PAPER_MAX_BYTES = 256 * 1024

// Read only, and not waiting where the system can say so: a FIFO opened to be
// read waits for a writer. Windows has no such flag.
const OPEN_TO_READ = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0)

const NOT_IGNORED_EXIT_CODE = 1

// The directory is the one where the work has it now; git is asked what
// it ignores
type PaperContext = { readonly directory: string; readonly run: RunGit }

// The reason a text is not given is worded to follow the path (`is not text`).
// A hidden paper is named nowhere; an unreadable one is listed, with its size
// when it is there.
type PaperRead =
  | { readonly text: string; readonly bytes: number }
  | { readonly refused: 'hidden' | 'unreadable'; readonly reason: string; readonly bytes?: number }

// The real path is undefined when the file is not there
type JudgedPath = { readonly hidden: string } | { readonly real: string | undefined }

/** Why the path `file`, from the main checkout, is hidden; nothing when it is not. Never reads the file. */
export function hiddenPaperReason(mainCheckout: string, file: string, context: PaperContext): string | undefined {
  const judged = judgedPath(mainCheckout, file, context)
  return 'hidden' in judged ? judged.hidden : undefined
}

/**
 * The paper at `file`, from the main checkout, as the rule reads it: one rule for what is listed, served, read and
 * named. A path is judged by the name the system opens, not as it is spelled. It is hidden, named nowhere, when it is
 * outside the checkout, has a name the app never makes (a `:` or a NUL), is spelled otherwise than the file it opens
 * (a link, a short name, a stream, another case), is in `.git`, is `.env` or `.env.*`, is in the state directory but
 * outside its work's directory, is elsewhere ignored by git, or cannot be judged. A paper not hidden is listed; its text
 * is given when it is a regular text file that is not too large, still the file judged when it is read.
 */
export function readPaperFile(mainCheckout: string, file: string, context: PaperContext): PaperRead {
  const judged = judgedPath(mainCheckout, file, context)
  if ('hidden' in judged) {
    return { refused: 'hidden', reason: judged.hidden }
  }
  if (judged.real === undefined) {
    return { refused: 'unreadable', reason: 'is not there' }
  }
  return readSmallTextFile(path.resolve(mainCheckout, file), judged.real)
}

/** Whether the rule hides a paper: it is named nowhere. */
export function isHiddenPaper(paper: PaperRead): boolean {
  return 'refused' in paper && paper.refused === 'hidden'
}

// Judged by the name as given, then by the name the system opens, which has to
// be the same
function judgedPath(mainCheckout: string, file: string, context: PaperContext): JudgedPath {
  const given = path.relative(mainCheckout, path.resolve(mainCheckout, file))
  const spellingProblem = spellingReason(given)
  if (spellingProblem) {
    return { hidden: spellingProblem }
  }
  let found: { readonly relative: string; readonly real: string | undefined }
  try {
    found = foundPath(mainCheckout, given)
  } catch (error) {
    if (isFileSystemError(error)) {
      return { hidden: 'cannot be judged: its text is not shown' }
    }
    throw toError(error)
  }
  // Case too: a spelling that is not the file's own is not trusted to name it
  if (found.relative !== given) {
    return {
      hidden: 'is not where its path says (a link, or another name of a file): its text is not shown',
    }
  }
  const nameProblem = nameReason(mainCheckout, found.relative.split(path.sep).join('/'), context)
  return nameProblem ? { hidden: nameProblem } : { real: found.real }
}

// By the spelling alone: outside the checkout, or a name the app never makes
function spellingReason(given: string): string | undefined {
  if (given === '' || given.startsWith('..') || path.isAbsolute(given)) {
    return 'is not a file inside the repository'
  }
  // `:` names a stream or a drive on Windows; a NUL ends a path. The app makes
  // no name with either.
  const hasColonOrNul = /[:\0]/.test(given)
  return hasColonOrNul ? 'has a `:` or a NUL: its text is not shown' : undefined
}

// What the given path opens, from the checkout, as the system names it: the
// nearest part of it that is there, resolved, then the rest as given. The real
// path is given only when the whole of it is there.
function foundPath(
  mainCheckout: string,
  given: string
): { readonly relative: string; readonly real: string | undefined } {
  const full = path.resolve(mainCheckout, given)
  let nearest = full
  while (!fs.lstatSync(nearest, { throwIfNoEntry: false })) {
    nearest = path.dirname(nearest)
  }
  const real = fs.realpathSync.native(nearest)
  const relative = path.join(
    path.relative(fs.realpathSync.native(mainCheckout), real),
    path.relative(nearest, full)
  )
  return { relative, real: nearest === full ? real : undefined }
}

/**
 * Why a file is never shown by its path alone, from the checkout with `/`: it is in `.git`, or is `.env` or `.env.*`.
 * Nothing for any other.
 */
export function secretFileReason(relativePath: string): string | undefined {
  const parts = relativePath.toLowerCase().split('/')
  // Git never ignores its own directory, which may hold a remote's credentials
  if (parts.includes('.git')) {
    return "is in git's own directory: its text is not shown"
  }
  const isOfSecrets = parts.some((part) => {
    return part === WORK_APP_PATHS.env || part.startsWith(`${WORK_APP_PATHS.env}.`)
  })
  return isOfSecrets ? 'is a file of secrets: its text is not shown' : undefined
}

// Takes the path by its own name, from the checkout, with `/`
function nameReason(mainCheckout: string, relativePath: string, context: PaperContext): string | undefined {
  const secret = secretFileReason(relativePath)
  if (secret) {
    return secret
  }
  if (relativePath.toLowerCase().split('/')[0] === STATE_DIRECTORY) {
    const isInDirectory = relativePath.startsWith(`${context.directory}/`)
    return isInDirectory
      ? undefined
      : `is in ${STATE_DIRECTORY} but not in its work's directory: its text is not shown`
  }
  return isIgnoredByGit(mainCheckout, relativePath, context.run)
    ? 'is ignored by git: its text is not shown'
    : undefined
}

// Any failure of `run` but git's own "not ignored" counts as ignored: what git
// cannot say is taken on the safe side
function isIgnoredByGit(mainCheckout: string, relativePath: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', relativePath], mainCheckout)
    return true
  } catch (error) {
    const isNotIgnored = error instanceof Error && 'exitCode' in error && error.exitCode === NOT_IGNORED_EXIT_CODE
    return !isNotIgnored
  }
}

// The text is read from what was opened, and only when that is still the file
// judged: the same real path and the same file, of one name (a link put in its
// place since is not followed). A regular file, not too large, with no NUL
// byte.
function readSmallTextFile(full: string, real: string): PaperRead {
  let fd: number
  try {
    // eslint-disable-next-line bemoje/no-unchecked-fs-writes -- opened to read only, by a flag the rule does not know
    fd = fs.openSync(full, OPEN_TO_READ)
  } catch (error) {
    return unreadableOrThrow(error)
  }
  try {
    return readOpened(fd, full, real)
  } catch (error) {
    return unreadableOrThrow(error)
  } finally {
    closeRead(fd)
  }
}

function unreadableOrThrow(error: unknown): PaperRead {
  if (!isFileSystemError(error)) {
    throw toError(error)
  }
  return {
    refused: 'unreadable',
    reason: error.code === 'ENOENT' ? 'is not there' : 'cannot be read',
  }
}

// An error of the file system on close takes nothing from what was read
function closeRead(fd: number): void {
  try {
    fs.closeSync(fd)
  } catch (error) {
    if (!isFileSystemError(error)) {
      throw toError(error)
    }
  }
}

function readOpened(fd: number, full: string, real: string): PaperRead {
  const stat = fs.fstatSync(fd, { bigint: true })
  const doubt = openedDoubt(stat, full, real)
  if (doubt) {
    return { refused: 'hidden', reason: `${doubt}: its text is not shown` }
  }
  const bytes = Number(stat.size)
  const unreadable = (reason: string): PaperRead => {
    return { refused: 'unreadable', reason, bytes }
  }
  if (!stat.isFile()) {
    return unreadable('is not a regular file')
  }
  if (bytes > PAPER_MAX_BYTES) {
    return unreadable(`is larger than ${PAPER_MAX_BYTES / 1024} KB: open it from its path`)
  }
  const content = readUpTo(fd, bytes)
  return content.includes(0)
    ? unreadable('is not text')
    : { text: content.toString('utf8'), bytes: content.length }
}

// In a loop, as one read, on a share say, may give only a part. Fewer bytes
// where the file ends sooner.
function readUpTo(fd: number, bytes: number): Buffer {
  const buffer = Buffer.alloc(bytes)
  let done = 0
  while (done < bytes) {
    const bytesRead = fs.readSync(fd, buffer, done, bytes - done, done)
    if (bytesRead === 0) {
      break
    }
    done += bytesRead
  }
  return buffer.subarray(0, done)
}

function openedDoubt(opened: fs.BigIntStats, full: string, real: string): string | undefined {
  // Some shares and file systems number every file 0: then no file can be told
  // from another
  if (opened.ino === 0n) {
    return 'cannot be judged'
  }
  // A paper the app makes has one name: a hard link is another name of a file
  // judged elsewhere, as `.env`
  if (opened.isFile() && opened.nlink !== 1n) {
    return 'has another name too (a hard link)'
  }
  return isStillJudged(opened, full, real) ? undefined : 'changed while it was read'
}

function isStillJudged(opened: fs.BigIntStats, full: string, real: string): boolean {
  try {
    const current = fs.statSync(real, { bigint: true })
    return fs.realpathSync.native(full) === real && current.dev === opened.dev && current.ino === opened.ino
  } catch (error) {
    if (isFileSystemError(error)) {
      return false
    }
    throw toError(error)
  }
}
