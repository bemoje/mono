import type { AgentStep } from './agentSteps'
import type { RunGit } from '../git/runGit'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

// A new file larger than this is not read to count its lines
const LINE_COUNT_MAX_BYTES = 512 * 1024
// What git's porcelain status writes before a file: two letters and a space
const STATUS_PREFIX_LENGTH = '?? '.length

type ChangedFile = {
  /** From the worktree's root, with `/`. */
  readonly path: string
  readonly state: 'added' | 'changed' | 'deleted'
  readonly plus: number
  readonly minus: number
  readonly committed: boolean
  /** When it was last seen to change. */
  readonly at: string
}

/**
 * What an agent is doing, for the site: what it did last and which files it has
 * changed.
 *
 * - Its files are what differs between the commit its worktree stood at when it
 *   was first seen and its working tree now, as git says it; one is committed
 *   when `git status` no longer lists it.
 * - In the main checkout, where the lead and other agents change files too,
 *   only the files its own file tools wrote are its own (what others changed in
 *   them counts too), and its commits are those that touch them. What its shell
 *   commands change there cannot be told from what others change, so it is not
 *   counted, only said to have run one.
 */
export type AgentActivity = {
  /** When this was written, but for the step, which may be newer. */
  readonly at: string
  /** Its worktree, from the main checkout, with `/`; empty for one that works in the main checkout. */
  readonly worktree: string
  /** The commit its worktree stood at when it was first seen. */
  readonly start: string
  /** What it is doing: begun and not yet over (a shell command's description). */
  readonly doing?: { readonly what: string; readonly since: string }
  /** The step that runs now, as the hooks around its tool calls last left it. */
  readonly step?: AgentStep
  /** When its start hook last ran: at its first start, and again each time it is sent on. */
  readonly startedAt?: string
  /** What it did last. */
  readonly did?: { readonly what: string; readonly at: string }
  readonly commits: number
  readonly files: readonly ChangedFile[]
  /**
   * In the main checkout, every file its own file tools wrote, from the main
   * checkout with `/`: of them, those that differ are its changed files. Never
   * lost to a row written at the same time.
   */
  readonly written?: readonly string[]
  /** In the main checkout: it ran a shell command, and what such a command changed is not among its files. */
  readonly byShell?: true
}

/** What a tool call says of the agent's doings: begun (the hook before the tool ran) or over. */
export type ToolCall = {
  readonly isPreToolUse: boolean
  readonly tool: string
  /** The file a file tool wrote, absolute or from the worktree. */
  readonly file?: string
  /**
   * A shell command's description, never the command: a command may hold a
   * secret, and this is read by a page.
   */
  readonly description?: string
  /** A shell command: the call does not say what it changed. */
  readonly shell?: true
}

/** When an agent last gave a sign of life: its row was written, or its step began. */
export function lastSignAtOf({ at, step }: Pick<AgentActivity, 'at' | 'step'>): string {
  return step && step.since > at ? step.since : at
}

// The lines of a new file, or 0 when it is large, gone or not text
function countLines(file: string): number {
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

// What the agent is doing now, or did last, as the tool call says it
function doingAndDid(
  previous: AgentActivity | undefined,
  call: ToolCall,
  when: { readonly at: string; readonly touched?: string }
): Pick<AgentActivity, 'doing' | 'did'> {
  const fallback = call.description ?? `a ${call.tool} call`
  if (call.isPreToolUse) {
    return { doing: { what: fallback, since: when.at }, ...(previous?.did ? { did: previous.did } : {}) }
  }
  return { did: { what: when.touched ? `edited ${when.touched}` : fallback, at: when.at } }
}

type GitInDirectory = (args: readonly string[]) => string

// Git in `directory`, its paths unquoted, and a path given to it taken as
// it is, never as a pattern
function gitIn(directory: string, run: RunGit): GitInDirectory {
  return (args) => {
    return run(['-c', 'core.quotepath=false', '--literal-pathspecs', ...args], directory)
  }
}

// The file a tool call wrote, from `root` with `/`; none when there is none or
// it is outside `root`
function relativePathInside(root: string, file: string | undefined): string | undefined {
  const relative = file ? path.relative(root, path.resolve(root, file)) : ''
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative)
    ? relative.replaceAll('\\', '/')
    : undefined
}

// `--` and the paths git is to look at, or nothing for all of them
function pathspecArgs(files: readonly string[] | undefined): string[] {
  return files ? ['--', ...files] : []
}

type LineCounts = { readonly plus: number; readonly minus: number }

// The commit an agent's files are counted from, and git's numbers of what
// differs from it. When the commit it began at is gone (a history made anew),
// it begins again at the head, or no row would ever be written again
function diffSinceStart(
  git: GitInDirectory,
  startBefore: string | undefined,
  files?: readonly string[]
): { start: string; numstat: string } {
  const head = () => {
    return git(['rev-parse', 'HEAD']).trim()
  }
  const numstatSince = (start: string) => {
    return { start, numstat: git(['diff', '--numstat', '-z', '--no-renames', start, ...pathspecArgs(files)]) }
  }
  if (!startBefore) {
    return numstatSince(head())
  }
  try {
    return numstatSince(startBefore)
  } catch {
    return numstatSince(head())
  }
}

// The files `git status` lists: those not committed, and of them the ones git
// does not track yet
function uncommittedFiles(
  git: GitInDirectory,
  files?: readonly string[]
): { uncommitted: Set<string>; untracked: string[] } {
  const uncommitted = new Set<string>()
  const untracked: string[] = []
  const status = git([
    'status',
    '--porcelain=v1',
    '-z',
    '--untracked-files=all',
    '--no-renames',
    ...pathspecArgs(files),
  ])
  for (const entry of splitNul(status)) {
    const file = entry.slice(STATUS_PREFIX_LENGTH)
    uncommitted.add(file)
    if (entry.startsWith('??')) {
      untracked.push(file)
    }
  }
  return { uncommitted, untracked }
}

// The parts of what git wrote with `-z`, the empty ones left out
function splitNul(text: string): string[] {
  return text.split('\0').filter(Boolean)
}

// The lines added and removed of each tracked file, from
// `git diff --numstat -z`
function lineCountsOf(numstat: string): Map<string, LineCounts> {
  const counts = new Map<string, LineCounts>()
  for (const entry of splitNul(numstat)) {
    const [plus = '0', minus = '0', file = ''] = entry.split('\t')
    if (file) {
      counts.set(file, { plus: Number(plus) || 0, minus: Number(minus) || 0 })
    }
  }
  return counts
}

const STATE_OF_LETTER: Readonly<Record<string, ChangedFile['state']>> = { A: 'added', D: 'deleted' }

// Whether each tracked file was added, changed or deleted, from
// `git diff --name-status -z`: a letter, then its file
function fileStatesOf(nameStatus: string): Map<string, ChangedFile['state']> {
  const states = new Map<string, ChangedFile['state']>()
  const tokens = splitNul(nameStatus)
  for (let i = 0; i + 1 < tokens.length; i += 2) {
    // Both are there: the loop ends one before the last
    states.set(tokens[i + 1]!, STATE_OF_LETTER[tokens[i]!] ?? 'changed')
  }
  return states
}

// What git is asked about: the worktree, the commit counted from, git's numbers
// since, and the only paths looked at, when given
type DiffRange = {
  readonly worktree: string
  readonly start: string
  readonly numstat: string
  readonly files?: readonly string[]
}

// What differs in the worktree from the commit the agent began at, of the
// range's paths when given: the tracked files by git's numbers, then the files
// git does not track yet. A file keeps the time it was last seen to change,
// unless the tool call touched it
function changedFilesSince(
  git: GitInDirectory,
  range: DiffRange,
  seen: {
    // The agent's files as last saved
    readonly previous: readonly ChangedFile[]
    // The file the tool call wrote, from the worktree
    readonly touched: string | undefined
    readonly at: string
  }
): ChangedFile[] {
  const { uncommitted, untracked } = uncommittedFiles(git, range.files)
  const { states, counts } = diffStates(git, range, untracked)
  const previousByPath = new Map(
    seen.previous.map((file) => {
      return [file.path, file]
    })
  )
  return [...states]
    .map(([file, state]): ChangedFile => {
      const { plus, minus } = counts.get(file) ?? { plus: 0, minus: 0 }
      const current = { path: file, state, plus, minus, committed: !uncommitted.has(file) }
      return mergeWithPrevious(current, previousByPath.get(file), seen)
    })
    .sort((a, b) => {
      return a.path.localeCompare(b.path)
    })
}

// Whether each file differs and by how many lines: the tracked by git, then
// those git does not track yet, as added
function diffStates(
  git: GitInDirectory,
  range: DiffRange,
  untracked: readonly string[]
): { states: Map<string, ChangedFile['state']>; counts: Map<string, LineCounts> } {
  const counts = lineCountsOf(range.numstat)
  const nameStatus = git([
    'diff',
    '--name-status',
    '-z',
    '--no-renames',
    range.start,
    ...pathspecArgs(range.files),
  ])
  const states = fileStatesOf(nameStatus)
  for (const file of untracked) {
    states.set(file, 'added')
    counts.set(file, { plus: countLines(path.join(range.worktree, file)), minus: 0 })
  }
  return { states, counts }
}

// A file as it differs now, with when it was last seen to change: as before
// when nothing of it changed and the call did not touch it
function mergeWithPrevious(
  current: Omit<ChangedFile, 'at'>,
  previous: ChangedFile | undefined,
  seen: { readonly touched: string | undefined; readonly at: string }
): ChangedFile {
  const isAsBefore =
    previous?.plus === current.plus &&
    previous.minus === current.minus &&
    previous.state === current.state &&
    current.path !== seen.touched
  return { ...current, at: isAsBefore ? previous.at : seen.at }
}

// How many commits the worktree has since `start`, only those that touch
// `files` when given; none when the start is gone from its history (a rebase)
function countCommitsSince(git: GitInDirectory, start: string, files?: readonly string[]): number {
  try {
    return Number(git(['rev-list', '--count', `${start}..HEAD`, ...pathspecArgs(files)]).trim()) || 0
  } catch {
    return 0
  }
}

// A tool call of an agent, and the agent's row as it was last saved, none for
// its first call
type CallAndLastRow = { readonly previous: AgentActivity | undefined; readonly call: ToolCall }

/**
 * The row of an agent in a worktree of its own as it is now, from git in the worktree and from what the tool call says.
 */
export function activityInWorktree(
  directories: { readonly mainCheckout: string; readonly worktree: string },
  seen: CallAndLastRow,
  how: {
    readonly run: RunGit
    /** Milliseconds since 1970. */
    readonly now?: number
  }
): AgentActivity {
  const { mainCheckout, worktree } = directories
  const { previous, call } = seen
  const at = isoTime(how.now)
  const git = gitIn(worktree, how.run)
  const since = diffSinceStart(git, previous?.start)
  const touched = relativePathInside(worktree, call.file)
  return {
    at,
    worktree: path.relative(mainCheckout, worktree).replaceAll('\\', '/'),
    start: since.start,
    ...doingAndDid(previous, call, { at, ...(touched ? { touched } : {}) }),
    commits: countCommitsSince(git, since.start),
    files: changedFilesSince(git, { ...since, worktree }, { previous: previous?.files ?? [], touched, at }),
  }
}

// The ISO time of `now`, in milliseconds since 1970, or of the clock
function isoTime(now: number | undefined): string {
  return new Date(now ?? Date.now()).toISOString()
}

/**
 * The row of an agent that works in the main checkout. Before a tool runs nothing is new of its files, and git is not
 * asked; a row saved before its starting commit was kept begins now.
 */
export function activityInMainCheckout(
  mainCheckout: string,
  seen: CallAndLastRow,
  how: {
    readonly run: RunGit
    /** Milliseconds since 1970. */
    readonly now?: number
  }
): AgentActivity {
  const { previous, call } = seen
  const at = isoTime(how.now)
  if (previous?.start && call.isPreToolUse) {
    return { ...previous, at, ...doingAndDid(previous, call, { at }) }
  }
  const git = gitIn(mainCheckout, how.run)
  const touched = relativePathInside(mainCheckout, call.file)
  const doings = doingAndDid(previous, call, { at, ...(touched ? { touched } : {}) })
  const written = mergedWrittenFiles(previous, touched ? { written: [touched] } : undefined)
  const byShell = previous?.byShell || call.shell ? ({ byShell: true } as const) : {}
  if (written.length === 0) {
    const start = previous?.start || git(['rev-parse', 'HEAD']).trim()
    return { at, worktree: '', start, ...doings, commits: 0, files: [], ...byShell }
  }
  const since = { ...diffSinceStart(git, previous?.start, written), files: written }
  return {
    at,
    worktree: '',
    start: since.start,
    ...doings,
    commits: countCommitsSince(git, since.start, written),
    files: changedFilesSince(
      git,
      { ...since, worktree: mainCheckout },
      { previous: previous?.files ?? [], touched, at }
    ),
    written,
    ...byShell,
  }
}

/**
 * The row of an agent to save, of the row saved before and the one given: the
 * hooks before and after one short command run at the same time, and the one
 * that began first may end last. One row is kept, with the written files either
 * says: those of the main checkout are known only so.
 */
export function activityAfterSave(previous: AgentActivity | undefined, saved: AgentActivity): AgentActivity {
  const kept = activityToKeep(previous, saved)
  const written = mergedWrittenFiles(previous, saved)
  // Only what saves a step or a start changes it: a row made from an older one
  // holds an older one
  const step = previous?.step ? { step: previous.step } : {}
  const started = previous?.startedAt ? { startedAt: previous.startedAt } : {}
  return { ...kept, ...step, ...started, ...(written.length > 0 ? { written } : {}) }
}

// Of two rows of an agent written at once, the one to keep: one in a worktree
// over one in the main checkout (a call that shows no worktree is made from the
// row before it), else the newer
function activityToKeep(previous: AgentActivity | undefined, saved: AgentActivity): AgentActivity {
  if (previous && Boolean(previous.worktree) !== Boolean(saved.worktree)) {
    return previous.worktree ? previous : saved
  }
  return !previous || previous.at <= saved.at ? saved : previous
}

// The files written of two rows of an agent, each once
function mergedWrittenFiles(
  one: Pick<AgentActivity, 'written'> | undefined,
  other: Pick<AgentActivity, 'written'> | undefined
): string[] {
  return [...new Set([...(one?.written ?? []), ...(other?.written ?? [])])].sort()
}
