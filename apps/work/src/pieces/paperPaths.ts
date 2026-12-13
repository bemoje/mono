import type { RunGit } from '../git/runGit'
import { WORK_DIR } from './workNames'
import type { WorkPiece } from './pieces'
/**
 * Which file is a paper of a piece, and reading it: one rule for what the site lists and serves, what the status
 * reads and what `yarn work find` names. A path is no free text (an old event names a design or a plan), so a path is
 * hidden, named nowhere, when it is outside the checkout, in `.git`, `.env` or `.env.*`, under `.work/` but outside
 * its piece's folder (`.work/work.db`), elsewhere ignored by git, or a link or behind one. A paper that is not hidden
 * is listed, and its text is given when it is there, a regular file, at most `PAPER_MOST` bytes and text.
 */
import fs from 'node:fs'
import path from 'node:path'

/** The most of a paper that is given; a larger one is opened from its path. */
const PAPER_MOST = 256 * 1024

/** The exit code of `git check-ignore` for a path that no rule ignores. */
const NOT_IGNORED = 1

/** What decides a piece's paper: its folder where it is now, and git to ask what it ignores. */
type PaperRules = { readonly folder: string; readonly run: RunGit }

/**
 * A paper as the rule reads it: its text, or why its text is not given. A `hidden` one is named nowhere; an
 * `unreadable` one is listed, with its size when it is there.
 */
type PaperRead =
  | { readonly text: string; readonly bytes: number }
  | { readonly refused: 'hidden' | 'unreadable'; readonly reason: string; readonly bytes?: number }

/** The paper at `file`, from the main checkout, as the rule reads it. */
export function readPaperFile(main: string, file: string, rules: PaperRules): PaperRead {
  const hidden = hiddenReason(main, file, rules) ?? linkReason(main, file)
  return hidden ? { refused: 'hidden', reason: hidden } : readText(main, file)
}

/** `piece` with no design or plan that is hidden. */
export function withoutHiddenPapers(main: string, piece: WorkPiece, run: RunGit): WorkPiece {
  const { design, plan, ...rest } = piece
  const isShown = (file: string | undefined): file is string => {
    return file !== undefined && !isHidden(readPaperFile(main, file, { folder: piece.folder, run }))
  }
  return { ...rest, ...(isShown(design) ? { design } : {}), ...(isShown(plan) ? { plan } : {}) }
}

/** Whether the rule hides a paper: it is named nowhere. */
export function isHidden(paper: PaperRead): boolean {
  return 'refused' in paper && paper.refused === 'hidden'
}

/** Why the path `file`, from the main checkout, is hidden by where it is; the file need not be there. */
function hiddenReason(main: string, file: string, rules: PaperRules): string | undefined {
  const inside = path.relative(main, path.resolve(main, file)).replaceAll('\\', '/')
  if (inside === '' || inside.startsWith('..') || path.isAbsolute(inside)) {
    return `${file} is not a file inside the repository`
  }
  const parts = inside.toLowerCase().split('/')
  // Git never ignores its own folder, which may hold a remote's credentials
  if (parts.includes('.git')) {
    return `${file} is in git's own folder: its text is not shown`
  }
  const isOfSecrets = parts.some((part) => {
    return part === '.env' || part.startsWith('.env.')
  })
  if (isOfSecrets) {
    return `${file} is a file of secrets: its text is not shown`
  }
  if (parts[0] === WORK_DIR) {
    const isInFolder = inside.startsWith(`${rules.folder}/`)
    return isInFolder
      ? undefined
      : `${file} is in ${WORK_DIR} but not in its piece's folder: its text is not shown`
  }
  return isIgnoredByGit(main, inside, rules.run) ? `${file} is ignored by git: its text is not shown` : undefined
}

/** Whether git ignores a path of the checkout. What git cannot say counts as ignored: the safe side. */
function isIgnoredByGit(main: string, file: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', file], main)
    return true
  } catch (error) {
    return (error as { exitCode?: number }).exitCode !== NOT_IGNORED
  }
}

/** Why a path is not where it says: it, or the nearest folder of it that is there, is a link or lies behind one. */
function linkReason(main: string, file: string): string | undefined {
  let nearest = path.resolve(main, file)
  while (!fs.lstatSync(nearest, { throwIfNoEntry: false })) {
    nearest = path.dirname(nearest)
  }
  const isWhereSaid =
    !fs.lstatSync(nearest).isSymbolicLink() &&
    path.relative(fs.realpathSync(main), fs.realpathSync(nearest)) === path.relative(main, nearest)
  return isWhereSaid ? undefined : `${file} is a link, or lies behind one: its text is not given`
}

/** The text of a file, read from what was opened: a regular file, at most `PAPER_MOST` bytes, no NUL byte. */
function readText(main: string, file: string): PaperRead {
  let fd: number
  try {
    fd = fs.openSync(path.join(main, file), 'r')
  } catch (error) {
    const isMissing = (error as NodeJS.ErrnoException).code === 'ENOENT'
    return { refused: 'unreadable', reason: `${file} ${isMissing ? 'is not there' : 'cannot be read'}` }
  }
  try {
    const stat = fs.fstatSync(fd)
    const unreadable = (reason: string): PaperRead => {
      return { refused: 'unreadable', reason: `${file} ${reason}`, bytes: stat.size }
    }
    if (!stat.isFile()) {
      return unreadable('is not a regular file')
    }
    if (stat.size > PAPER_MOST) {
      return unreadable(`is larger than ${PAPER_MOST / 1024} KB: open it from its path`)
    }
    const bytes = Buffer.alloc(stat.size)
    const read = fs.readSync(fd, bytes, 0, stat.size, 0)
    return bytes.subarray(0, read).includes(0)
      ? unreadable('is not text')
      : { text: bytes.subarray(0, read).toString('utf8'), bytes: read }
  } finally {
    fs.closeSync(fd)
  }
}
