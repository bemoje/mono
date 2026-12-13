import type { RunGit } from '../git/runGit'
import { WORK_DIR } from './workNames'
import type { WorkPiece } from './pieces'
/**
 * Which file is a paper of a piece, and reading it: one rule for what the site lists and serves, what the status
 * reads and what `yarn work find` names. A path is no free text (an old event names a design or a plan), so it is
 * judged by the name the system opens, not as it is spelled: a path is hidden, named nowhere, when it is outside the
 * checkout, has a name the app never makes (a `:` or a NUL), is spelled otherwise than the file it opens (a link, a
 * short name, a stream, another case), is in `.git`, is `.env` or `.env.*`, is under `.work/` but outside its piece's
 * folder (`.work/work.db`), is elsewhere ignored by git, or cannot be judged. A paper that is not hidden is listed;
 * its text is given when it is there, a regular file, at most `PAPER_MOST` bytes and text, and still the file judged
 * when it is read.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pieceNow } from './pieceFiles'
import { toError } from '@bemoje/object/toError'

/** The most of a paper that is given; a larger one is opened from its path. */
const PAPER_MOST = 256 * 1024

/** The exit code of `git check-ignore` for a path that no rule ignores. */
const NOT_IGNORED = 1

/** What decides a piece's paper: its folder where it is now, and git to ask what it ignores. */
export type PaperRules = { readonly folder: string; readonly run: RunGit }

/**
 * A paper as the rule reads it: its text, or why its text is not given. A `hidden` one is named nowhere; an
 * `unreadable` one is listed, with its size when it is there.
 */
export type PaperRead =
  | { readonly text: string; readonly bytes: number }
  | { readonly refused: 'hidden' | 'unreadable'; readonly reason: string; readonly bytes?: number }

/** A path as judged: why it is hidden, or the real path of the file when it is there. */
type JudgedPath = { readonly hidden: string } | { readonly real: string | undefined }

/** The piece where its folder is now, with no design or plan that is hidden. */
export function shownPiece(main: string, piece: WorkPiece, run: RunGit): WorkPiece {
  const now = pieceNow(main, piece)
  const { design, plan, ...rest } = now
  const isShown = (file: string | undefined): file is string => {
    return file !== undefined && hiddenPaperReason(main, file, { folder: now.folder, run }) === undefined
  }
  return { ...rest, ...(isShown(design) ? { design } : {}), ...(isShown(plan) ? { plan } : {}) }
}

/** Why the path `file`, from the main checkout, is hidden; nothing when it is not. Never reads the file. */
export function hiddenPaperReason(main: string, file: string, rules: PaperRules): string | undefined {
  const judged = judgedPath(main, file, rules)
  return 'hidden' in judged ? judged.hidden : undefined
}

/** The paper at `file`, from the main checkout, as the rule reads it. */
export function readPaperFile(main: string, file: string, rules: PaperRules): PaperRead {
  const judged = judgedPath(main, file, rules)
  if ('hidden' in judged) {
    return { refused: 'hidden', reason: judged.hidden }
  }
  if (judged.real === undefined) {
    return { refused: 'unreadable', reason: `${file} is not there` }
  }
  return readText(path.resolve(main, file), { file, real: judged.real })
}

/** Whether the rule hides a paper: it is named nowhere. */
export function isHidden(paper: PaperRead): boolean {
  return 'refused' in paper && paper.refused === 'hidden'
}

/** The path judged by its name as given, then by the name the system opens, which has to be the same. */
function judgedPath(main: string, file: string, rules: PaperRules): JudgedPath {
  const given = path.relative(main, path.resolve(main, file))
  const spelled = spellingReason(file, given)
  if (spelled) {
    return { hidden: spelled }
  }
  let found: { readonly relative: string; readonly real: string | undefined }
  try {
    found = foundPath(main, given)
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
  const named = nameReason(main, found.relative.replaceAll('\\', '/'), rules)
  return named ? { hidden: named } : { real: found.real }
}

/** Why a path is hidden by its spelling alone: outside the checkout, or a name the app never makes. */
function spellingReason(file: string, given: string): string | undefined {
  if (given === '' || given.startsWith('..') || path.isAbsolute(given)) {
    return `${file} is not a file inside the repository`
  }
  // `:` names a stream or a drive on Windows; a NUL ends a path
  const isMadeByTheApp = !/[:\0]/.test(given)
  return isMadeByTheApp ? undefined : `${file} is no name the app makes: its text is not shown`
}

/**
 * The path from the checkout of what `given` opens, as the system names it, and the file's real path when it is
 * there: the nearest part of it that is there, resolved, then the rest as given.
 */
function foundPath(main: string, given: string): { readonly relative: string; readonly real: string | undefined } {
  const full = path.resolve(main, given)
  let nearest = full
  while (!fs.lstatSync(nearest, { throwIfNoEntry: false })) {
    nearest = path.dirname(nearest)
  }
  const real = fs.realpathSync.native(nearest)
  const relative = path.join(path.relative(fs.realpathSync.native(main), real), path.relative(nearest, full))
  return { relative, real: nearest === full ? real : undefined }
}

/** Why a path, by its own name from the checkout with `/`, is hidden. */
function nameReason(main: string, inside: string, rules: PaperRules): string | undefined {
  const parts = inside.toLowerCase().split('/')
  // Git never ignores its own folder, which may hold a remote's credentials
  if (parts.includes('.git')) {
    return `${inside} is in git's own folder: its text is not shown`
  }
  const isOfSecrets = parts.some((part) => {
    return part === '.env' || part.startsWith('.env.')
  })
  if (isOfSecrets) {
    return `${inside} is a file of secrets: its text is not shown`
  }
  if (parts[0] === WORK_DIR) {
    const isInFolder = inside.startsWith(`${rules.folder}/`)
    return isInFolder
      ? undefined
      : `${inside} is in ${WORK_DIR} but not in its piece's folder: its text is not shown`
  }
  return isIgnoredByGit(main, inside, rules.run) ? `${inside} is ignored by git: its text is not shown` : undefined
}

/** Whether git ignores a path of the checkout. What git cannot say counts as ignored: the safe side. */
function isIgnoredByGit(main: string, inside: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', inside], main)
    return true
  } catch (error) {
    return (error as { exitCode?: number }).exitCode !== NOT_IGNORED
  }
}

/**
 * The text of the file at `full`, read from what was opened, and only when what was opened is still the file judged:
 * the same real path and the same file (a link put in its place since is not followed). A regular file, at most
 * `PAPER_MOST` bytes, no NUL byte.
 */
function readText(full: string, judged: { readonly file: string; readonly real: string }): PaperRead {
  const { file } = judged
  let fd: number
  try {
    fd = fs.openSync(full, 'r')
  } catch (error) {
    if (isFileSystemError(error)) {
      return {
        refused: 'unreadable',
        reason: `${file} ${error.code === 'ENOENT' ? 'is not there' : 'cannot be read'}`,
      }
    }
    throw toError(error)
  }
  try {
    const stat = fs.fstatSync(fd, { bigint: true })
    if (!isStillJudged(stat, full, judged.real)) {
      return { refused: 'hidden', reason: `${file} changed while it was read: its text is not shown` }
    }
    const bytes = Number(stat.size)
    const unreadable = (reason: string): PaperRead => {
      return { refused: 'unreadable', reason: `${file} ${reason}`, bytes }
    }
    if (!stat.isFile()) {
      return unreadable('is not a regular file')
    }
    if (bytes > PAPER_MOST) {
      return unreadable(`is larger than ${PAPER_MOST / 1024} KB: open it from its path`)
    }
    const buffer = Buffer.alloc(bytes)
    const read = fs.readSync(fd, buffer, 0, bytes, 0)
    return buffer.subarray(0, read).includes(0)
      ? unreadable('is not text')
      : { text: buffer.subarray(0, read).toString('utf8'), bytes: read }
  } finally {
    fs.closeSync(fd)
  }
}

/** Whether the file opened is the one judged: `full` still resolves to `real`, which is the same file. */
function isStillJudged(opened: fs.BigIntStats, full: string, real: string): boolean {
  try {
    const now = fs.statSync(real, { bigint: true })
    return fs.realpathSync.native(full) === real && now.dev === opened.dev && now.ino === opened.ino
  } catch (error) {
    if (isFileSystemError(error)) {
      return false
    }
    throw toError(error)
  }
}

/** An error of the file system about a path: it has a code, as ENOENT or ERR_INVALID_ARG_VALUE. */
function isFileSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && typeof (error as NodeJS.ErrnoException).code === 'string'
}
