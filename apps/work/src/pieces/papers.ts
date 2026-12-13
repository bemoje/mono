/**
 * A piece's papers: where they may be, which file is one, and reading it. One rule for what the site lists and serves,
 * what the status reads and what `yarn work find` names. A path is no free text (an old event names a design or a
 * plan), so it is judged by the name the system opens, not as it is spelled: a path is hidden, named nowhere, when it
 * is outside the checkout, has a name the app never makes (a `:` or a NUL), is spelled otherwise than the file it
 * opens (a link, a short name, a stream, another case), is in `.git`, is `.env` or `.env.*`, is under `.work/` but
 * outside its piece's folder (`.work/work.db`), is elsewhere ignored by git, or cannot be judged. A paper that is not
 * hidden is listed; its text is given when it is there, a regular file, at most `PAPER_MAX_BYTES` bytes and text, and
 * still the file judged when it is read.
 */
import type { RunGit } from '../git/runGit'
import { WORK_FOLDER } from '../workFolder'
import type { WorkPiece } from './pieces'
import fs from 'node:fs'
import path from 'node:path'
import { locatedPiece } from './pieceFolders'
import { toError } from '@bemoje/object/toError'

/** The most of a paper that is given; a larger one is opened from its path. */
export const PAPER_MAX_BYTES = 256 * 1024

/** Read only, and not waiting where the system can say so: a FIFO opened to be read waits for a writer. Windows has none. */
const OPEN_TO_READ = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0)

/** The exit code of `git check-ignore` for a path that no rule ignores. */
const NOT_IGNORED_EXIT_CODE = 1

/** What decides a piece's paper: its folder where it is now, and git to ask what it ignores. */
export type PaperRules = { readonly folder: string; readonly run: RunGit }

/**
 * A paper as the rule reads it: its text, or why its text is not given. A `hidden` one is named nowhere; an
 * `unreadable` one is listed, with its size when it is there.
 */
export type PaperRead =
  | { readonly text: string; readonly bytes: number }
  | { readonly refused: 'hidden' | 'unreadable'; readonly reason: string; readonly bytes?: number }

/** A paper of a piece that is not hidden. */
export type Paper = {
  readonly name: string
  /** From the main checkout. */
  readonly path: string
  /** None when it cannot be read: too large, not text, not there. */
  readonly text?: string
  /** None when it is not there. */
  readonly bytes?: number
}

/** A path as judged: why it is hidden, or the real path of the file when it is there. */
type JudgedPath = { readonly hidden: string } | { readonly real: string | undefined }

/** A paper as judged and there: its path as given, and the real path of the file. */
type JudgedFile = { readonly file: string; readonly real: string }

/** Codes of a file system call that come from a bug, a closed or wrong descriptor or argument, not from the file. */
const CODES_OF_A_BUG: ReadonlySet<unknown> = new Set(['EBADF', 'EINVAL', 'EFAULT'])

/** The piece where its folder is now, with no design or plan that is hidden. */
export function shownPiece(mainCheckout: string, piece: WorkPiece, run: RunGit): WorkPiece {
  const now = locatedPiece(mainCheckout, piece)
  const { design, plan, ...rest } = now
  const isShown = (file: string | undefined): file is string => {
    return file !== undefined && hiddenPaperReason(mainCheckout, file, { folder: now.folder, run }) === undefined
  }
  return { ...rest, ...(isShown(design) ? { design } : {}), ...(isShown(plan) ? { plan } : {}) }
}

/** The paths a piece's papers may be at: its design and its plan, then the files of its folder. */
export function paperPathsOf(mainCheckout: string, piece: WorkPiece): string[] {
  const named = [piece.design, piece.plan].filter((file) => {
    return file !== undefined
  })
  return [...new Set([...named, ...filesOfFolder(mainCheckout, piece.folder)])]
}

/** The files under a piece's folder, from the main checkout with `/`, the newest name first; none when it is not there. */
function filesOfFolder(mainCheckout: string, folder: string): string[] {
  const dir = path.join(mainCheckout, folder)
  if (!fs.existsSync(dir)) {
    return []
  }
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      return entry.isFile()
    })
    .map((entry) => {
      return path.relative(mainCheckout, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/')
    })
    .sort((a, b) => {
      return path.basename(b).localeCompare(path.basename(a))
    })
}

/** A piece's design and plan: the path its event names, else the newest `*-design.md` / `*-plan.md` of `paths`. */
export function designAndPlanOf(
  piece: WorkPiece,
  paths: readonly string[]
): { readonly design?: string; readonly plan?: string } {
  const newest = (kind: 'design' | 'plan') => {
    return paths.find((file) => {
      return new RegExp(`(?:^|-)${kind}\\.md$`, 'i').test(path.basename(file))
    })
  }
  const design = piece.design ?? newest('design')
  const plan = piece.plan ?? newest('plan')
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/** Why the path `file`, from the main checkout, is hidden; nothing when it is not. Never reads the file. */
export function hiddenPaperReason(mainCheckout: string, file: string, rules: PaperRules): string | undefined {
  const judged = judgedPath(mainCheckout, file, rules)
  return 'hidden' in judged ? judged.hidden : undefined
}

/** The paper at `file`, from the main checkout, as the rule reads it. */
export function readPaperFile(mainCheckout: string, file: string, rules: PaperRules): PaperRead {
  const judged = judgedPath(mainCheckout, file, rules)
  if ('hidden' in judged) {
    return { refused: 'hidden', reason: judged.hidden }
  }
  if (judged.real === undefined) {
    return { refused: 'unreadable', reason: `${file} is not there` }
  }
  return readSmallTextFile(path.resolve(mainCheckout, file), { file, real: judged.real })
}

/** Whether the rule hides a paper: it is named nowhere. */
export function isHidden(paper: PaperRead): boolean {
  return 'refused' in paper && paper.refused === 'hidden'
}

/** The path judged by its name as given, then by the name the system opens, which has to be the same. */
function judgedPath(mainCheckout: string, file: string, rules: PaperRules): JudgedPath {
  const given = path.relative(mainCheckout, path.resolve(mainCheckout, file))
  const spelled = spellingReason(file, given)
  if (spelled) {
    return { hidden: spelled }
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
  const named = nameReason(mainCheckout, found.relative.split(path.sep).join('/'), rules)
  return named ? { hidden: named } : { real: found.real }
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
function nameReason(mainCheckout: string, inside: string, rules: PaperRules): string | undefined {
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
  if (parts[0] === WORK_FOLDER) {
    const isInFolder = inside.startsWith(`${rules.folder}/`)
    return isInFolder
      ? undefined
      : `${inside} is in ${WORK_FOLDER} but not in its piece's folder: its text is not shown`
  }
  return isIgnoredByGit(mainCheckout, inside, rules.run)
    ? `${inside} is ignored by git: its text is not shown`
    : undefined
}

/** Whether git ignores a path of the checkout. What git cannot say counts as ignored: the safe side. */
function isIgnoredByGit(mainCheckout: string, inside: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', inside], mainCheckout)
    return true
  } catch (error) {
    return (error as { exitCode?: number }).exitCode !== NOT_IGNORED_EXIT_CODE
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
    const now = fs.statSync(real, { bigint: true })
    return fs.realpathSync.native(full) === real && now.dev === opened.dev && now.ino === opened.ino
  } catch (error) {
    if (isFileSystemError(error)) {
      return false
    }
    throw toError(error)
  }
}

/** An error of a call of the file system about the file, as ENOENT or EBUSY; not a bug of the caller, as EBADF. */
function isFileSystemError(error: unknown): error is NodeJS.ErrnoException {
  return (
    error instanceof Error && 'syscall' in error && !CODES_OF_A_BUG.has('code' in error ? error.code : undefined)
  )
}
