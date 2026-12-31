import type { RunGit } from './runGit'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { toError } from '@bemoje/fn/toError'

// A new file larger than this is not read to count its lines
const LINE_COUNT_MAX_BYTES = 512 * 1024
// What git's porcelain status writes before a file: two letters and a space
const STATUS_PREFIX_LENGTH = '?? '.length
const RAW_ENTRY_MARK = ':'
const NUMSTAT_PATTERN = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/

export type GitInDirectory = (args: readonly string[]) => string

/** A file of a diff: git's letter for what became of it, and its lines. */
export type DiffedFile = {
  readonly path: string
  readonly letter: string
  readonly plus: number
  readonly minus: number
}

// Before the command of each call that reads a checkout: paths unquoted, a path
// given to git taken as it is and never as a pattern, and no lock it can do
// without, so that it never stops a git command that works there
const READING_ARGS = ['--no-optional-locks', '-c', 'core.quotepath=false', '--literal-pathspecs'] as const

/** The arguments of git that read a checkout by the command `args`. */
export function readingArgs(args: readonly string[]): string[] {
  return [...READING_ARGS, ...args]
}

/** Git in `directory`, reading it. */
export function gitIn(directory: string, run: RunGit): GitInDirectory {
  return (args) => {
    return run(readingArgs(args), directory)
  }
}

/** The parts of what git wrote with `-z`, the empty ones left out. */
export function splitNul(text: string): string[] {
  return text.split('\0').filter(Boolean)
}

/** The files in what `git diff --raw --numstat -z --no-renames` printed, or `git log` of one commit with those. */
export function diffedFilesOf(output: string): DiffedFile[] {
  const letters = new Map<string, string>()
  const lines = new Map<string, Pick<DiffedFile, 'plus' | 'minus'>>()
  const tokens = splitNul(output).map((token) => {
    return token.replace(/^\n+/, '')
  })
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? ''
    if (token.startsWith(RAW_ENTRY_MARK)) {
      // The path is the token after what git says of it
      letters.set(tokens[++i] ?? '', token.split(' ').at(-1)?.charAt(0) ?? '')
      continue
    }
    const [, plus, minus, file] = NUMSTAT_PATTERN.exec(token) ?? []
    if (file) {
      // A binary file has `-` for both
      lines.set(file, { plus: Number(plus) || 0, minus: Number(minus) || 0 })
    }
  }
  return [...letters].map(([path, letter]) => {
    return { path, letter, plus: 0, minus: 0, ...lines.get(path) }
  })
}

/** The command of `git status` that lists what is not committed, of the paths of `files` when given. */
export function statusArgs(files?: readonly string[]): string[] {
  const args = ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames']
  return files ? [...args, '--', ...files] : args
}

/** In what that printed: the files not committed, and of them the ones git does not track yet. */
export function uncommittedFilesOf(status: string): { uncommitted: Set<string>; untracked: string[] } {
  const uncommitted = new Set<string>()
  const untracked: string[] = []
  for (const entry of splitNul(status)) {
    const file = entry.slice(STATUS_PREFIX_LENGTH)
    uncommitted.add(file)
    if (entry.startsWith('??')) {
      untracked.push(file)
    }
  }
  return { uncommitted, untracked }
}

/** The lines of a new file, or 0 when it is large, gone or not text. */
export function countLines(file: string): number {
  try {
    if (fs.statSync(file).size > LINE_COUNT_MAX_BYTES) {
      return 0
    }
    const bytes = fs.readFileSync(file)
    if (bytes.includes(0)) {
      return 0
    }
    const text = bytes.toString('utf8')
    return text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0
  } catch (error) {
    if (isFileSystemError(error)) {
      return 0
    }
    throw toError(error)
  }
}
