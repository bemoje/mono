/**
 * Which path is a piece's paper, and reading it: one rule for what the site lists and serves, what the status reads
 * and what `yarn work find` names. A path is judged by the name the system opens, not as it is spelled. It is hidden,
 * named nowhere, when it is outside the checkout, has a name the app never makes (a `:` or a NUL), is spelled
 * otherwise than the file it opens (a link, a short name, a stream, another case), is in `.git`, is `.env` or
 * `.env.*`, is under `.work/` but outside its piece's folder, is elsewhere ignored by git, or cannot be judged. A paper
 * not hidden is listed; its text is given when it is a regular text file of at most `PAPER_MAX_BYTES`, still the file
 * judged when it is read.
 */
import type { RunGit } from '../git/runGit'
import { WORK_FOLDER } from '../workFolder'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import path from 'node:path'
import { toError } from '@bemoje/object/toError'

/** The most of a paper that is given; a larger one is opened from its path. */
export const PAPER_MAX_BYTES = 256 * 1024

/** Read only, and not waiting where the system can say so: a FIFO opened to be read waits for a writer. Windows has none. */
const OPEN_TO_READ = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0)

/** The exit code of `git check-ignore` for a path that no rule ignores. */
const NOT_IGNORED_EXIT_CODE = 1

/** What decides a piece's paper: its folder where it is now, and git to ask what it ignores. */
type PaperContext = { readonly folder: string; readonly run: RunGit }

/**
 * A paper as the rule reads it: its text, or why its text is not given. A `hidden` one is named nowhere; an
 * `unreadable` one is listed, with its size when it is there.
 */
type PaperRead =
  | { readonly text: string; readonly bytes: number }
  | { readonly refused: 'hidden' | 'unreadable'; readonly reason: string; readonly bytes?: number }

/** A path as judged: why it is hidden, or the real path of the file when it is there. */
type JudgedPath = { readonly hidden: string } | { readonly real: string | undefined }

/** A paper as judged and there: its path as given, and the real path of the file. */
type JudgedFile = { readonly file: string; readonly real: string }

/** Why the path `file`, from the main checkout, is hidden; nothing when it is not. Never reads the file. */
export function hiddenPaperReason(mainCheckout: string, file: string, context: PaperContext): string | undefined {
  const judged = judgedPath(mainCheckout, file, context)
  return 'hidden' in judged ? judged.hidden : undefined
}

/** The paper at `file`, from the main checkout, as the rule reads it. */
export function readPaperFile(mainCheckout: string, file: string, context: PaperContext): PaperRead {
  const judged = judgedPath(mainCheckout, file, context)
  if ('hidden' in judged) {
    return { refused: 'hidden', reason: judged.hidden }
  }
  if (judged.real === undefined) {
    return { refused: 'unreadable', reason: `${file} is not there` }
  }
  return readSmallTextFile(path.resolve(mainCheckout, file), { file, real: judged.real })
}

/** Whether the rule hides a paper: it is named nowhere. */
export function isHiddenPaper(paper: PaperRead): boolean {
  return 'refused' in paper && paper.refused === 'hidden'
}

/** The path judged by its name as given, then by the name the system opens, which has to be the same. */
function judgedPath(mainCheckout: string, file: string, context: PaperContext): JudgedPath {
  const given = path.relative(mainCheckout, path.resolve(mainCheckout, file))
  const spellingProblem = spellingReason(file, given)
  if (spellingProblem) {
    return { hidden: spellingProblem }
  }
  let found: { readonly relative: string; readonly real: string | undefined }
  try {
    found = foundPath(mainCheckout, given)
  } catch (error) {
    if (isFileSystemError(error)) {
      return { hidden: `${file} cannot be judged: its text is not shown` }
    }
    throw toError(error)
  }
  // Case too: a spelling that is not the file's own is not trusted to name it
  if (found.relative !== given) {
    return {
      hidden: `${file} is not where its path says (a link, or another name of a file): its text is not shown`,
    }
  }
  const nameProblem = nameReason(mainCheckout, found.relative.split(path.sep).join('/'), context)
  return nameProblem ? { hidden: nameProblem } : { real: found.real }
}

/** Why a path is hidden by its spelling alone: outside the checkout, or a name the app never makes. */
function spellingReason(file: string, given: string): string | undefined {
  if (given === '' || given.startsWith('..') || path.isAbsolute(given)) {
    return `${file} is not a file inside the repository`
  }
  // `:` names a stream or a drive on Windows; a NUL ends a path. The app makes no name with either.
  const hasColonOrNul = /[:\0]/.test(given)
  return hasColonOrNul ? `${file} has a \`:\` or a NUL: its text is not shown` : undefined
}

/**
 * The path from the checkout of what `given` opens, as the system names it, and the file's real path when it is
 * there: the nearest part of it that is there, resolved, then the rest as given.
 */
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

/** Why a path, by its own name from the checkout with `/`, is hidden. */
function nameReason(mainCheckout: string, relativePath: string, context: PaperContext): string | undefined {
  const parts = relativePath.toLowerCase().split('/')
  // Git never ignores its own folder, which may hold a remote's credentials
  if (parts.includes('.git')) {
    return `${relativePath} is in git's own folder: its text is not shown`
  }
  const isOfSecrets = parts.some((part) => {
    return part === '.env' || part.startsWith('.env.')
  })
  if (isOfSecrets) {
    return `${relativePath} is a file of secrets: its text is not shown`
  }
  if (parts[0] === WORK_FOLDER) {
    const isInFolder = relativePath.startsWith(`${context.folder}/`)
    return isInFolder
      ? undefined
      : `${relativePath} is in ${WORK_FOLDER} but not in its piece's folder: its text is not shown`
  }
  return isIgnoredByGit(mainCheckout, relativePath, context.run)
    ? `${relativePath} is ignored by git: its text is not shown`
    : undefined
}

/**
 * Whether git ignores a path of the checkout. Any failure of `run` but git's own "not ignored" counts as ignored:
 * what git cannot say is taken on the safe side.
 */
function isIgnoredByGit(mainCheckout: string, relativePath: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', relativePath], mainCheckout)
    return true
  } catch (error) {
    const isNotIgnored = error instanceof Error && 'exitCode' in error && error.exitCode === NOT_IGNORED_EXIT_CODE
    return !isNotIgnored
  }
}

/**
 * The text of the file at `full`, read from what was opened, and only when what was opened is still the file judged:
 * the same real path and the same file, of one name (a link put in its place since is not followed). A regular file, at
 * most `PAPER_MAX_BYTES` bytes, no NUL byte.
 */
function readSmallTextFile(full: string, judged: JudgedFile): PaperRead {
  let fd: number
  try {
    fd = fs.openSync(full, OPEN_TO_READ)
  } catch (error) {
    return unreadableOrThrow(judged.file, error)
  }
  try {
    return readOpened(fd, full, judged)
  } catch (error) {
    return unreadableOrThrow(judged.file, error)
  } finally {
    closeRead(fd)
  }
}

/** The paper as unreadable for an error of the file system; any other error is thrown on. */
function unreadableOrThrow(file: string, error: unknown): PaperRead {
  if (!isFileSystemError(error)) {
    throw toError(error)
  }
  return {
    refused: 'unreadable',
    reason: `${file} ${error.code === 'ENOENT' ? 'is not there' : 'cannot be read'}`,
  }
}

/** Closes a file that was read: an error of the file system then takes nothing from what was read; any other is thrown on. */
function closeRead(fd: number): void {
  try {
    fs.closeSync(fd)
  } catch (error) {
    if (!isFileSystemError(error)) {
      throw toError(error)
    }
  }
}

/** The text of the opened file `fd`, as readSmallTextFile gives it. */
function readOpened(fd: number, full: string, judged: JudgedFile): PaperRead {
  const { file } = judged
  const stat = fs.fstatSync(fd, { bigint: true })
  const doubt = openedDoubt(stat, full, judged.real)
  if (doubt) {
    return { refused: 'hidden', reason: `${file} ${doubt}: its text is not shown` }
  }
  const bytes = Number(stat.size)
  const unreadable = (reason: string): PaperRead => {
    return { refused: 'unreadable', reason: `${file} ${reason}`, bytes }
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

/** The first `bytes` of the opened file, fewer where it ends sooner: a read, as on a share, may give a part. */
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

/** Why the file opened is not trusted to be the one judged; nothing when it is. */
function openedDoubt(opened: fs.BigIntStats, full: string, real: string): string | undefined {
  // Some shares and file systems number every file 0: then no file can be told from another
  if (opened.ino === 0n) {
    return 'cannot be judged'
  }
  // A paper the app makes has one name: a hard link is another name of a file judged elsewhere, as `.env`
  if (opened.isFile() && opened.nlink !== 1n) {
    return 'has another name too (a hard link)'
  }
  return isStillJudged(opened, full, real) ? undefined : 'changed while it was read'
}

/** Whether the file opened is the one judged: `full` still resolves to `real`, which is the same file. */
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
