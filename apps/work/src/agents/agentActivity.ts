/**
 * What the agents at work are doing, for the site: which files each has changed and what it did
 * last, as its row of the table `live` (../database/liveTable.ts) holds it.
 *
 * - An agent's row is written only by the hook that runs for that agent's own tool calls (../hooks/agentToolCall.ts).
 *   Two of them can run at once (before and after a short command, or calls made side by side): the newer entry is kept.
 * - An agent's files are what differs between the commit its worktree stood at when it was first seen and its working
 *   tree now, as git says it; one is committed when `git status` no longer lists it. In the main checkout, where the
 *   lead and other agents change files too, only the files its own file tools wrote are its own (what others changed
 *   in them counts too), and its commits are those that touch them. What its shell commands change there cannot be
 *   told from what others change, so it is not counted: `byShell` says it ran one.
 * - Of a shell command only its description is kept, never the command: a command may hold a secret, and this is read
 *   by a page.
 */
import type { RunGit } from '../git/runGit'
import fs from 'node:fs'
import path from 'node:path'

/** A new file larger than this is not read to count its lines. */
const LINE_COUNT_MAX_BYTES = 512 * 1024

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

export type AgentActivity = {
  /** When this entry was written: the agent's last sign of life. */
  readonly at: string
  /** Its worktree, from the main checkout, with `/`; empty for one that works in the main checkout. */
  readonly worktree: string
  /** The commit its worktree stood at when it was first seen. */
  readonly start: string
  /** What it is doing: begun and not yet over (a shell command's description). */
  readonly doing?: { readonly what: string; readonly since: string }
  /** What it did last. */
  readonly did?: { readonly what: string; readonly at: string }
  readonly commits: number
  readonly files: readonly ChangedFile[]
  /**
   * In the main checkout, every file its own file tools wrote, from the main checkout with `/`: `files` are those of
   * them that differ. Never lost to an entry written at the same time (`saveAgentActivityAndPrune`).
   */
  readonly written?: readonly string[]
  /** In the main checkout: it ran a shell command, and what such a command changed is not among `files`. */
  readonly byShell?: true
}

/** What a tool call says of the agent's doings: begun (`before` the tool ran) or over. */
export type ToolCall = {
  readonly before: boolean
  readonly tool: string
  /** The file a file tool wrote, absolute or from the worktree. */
  readonly file?: string
  /** A shell command's description, never the command. */
  readonly description?: string
  /** A shell command: the call does not say what it changed. */
  readonly shell?: true
}

const nulSeparated = (said: string) => {
  return said.split('\0').filter(Boolean)
}

/** The lines of a new file, or 0 when it is large, gone or not text. */
function countLines(file: string): number {
  try {
    if (fs.statSync(file).size > LINE_COUNT_MAX_BYTES) {
      return 0
    }
    const bytes = fs.readFileSync(file)
    if (bytes.includes(0)) {
      return 0
    }
    const said = bytes.toString('utf8')
    return said ? said.split('\n').length - (said.endsWith('\n') ? 1 : 0) : 0
  } catch {
    return 0
  }
}

/** What the agent is doing now, or did last, as the tool call says it. */
function doingAndDid(
  before: AgentActivity | undefined,
  call: ToolCall,
  when: { readonly at: string; readonly touched?: string }
): Pick<AgentActivity, 'doing' | 'did'> {
  const fallback = call.description ?? `a ${call.tool} call`
  if (call.before) {
    return { doing: { what: fallback, since: when.at }, ...(before?.did ? { did: before.did } : {}) }
  }
  return { did: { what: when.touched ? `edited ${when.touched}` : fallback, at: when.at } }
}

type GitInFolder = (args: readonly string[]) => string

/** Git in `folder`, its paths unquoted and a path given to it taken as it is, never as a pattern. */
function gitIn(folder: string, run: RunGit): GitInFolder {
  return (args) => {
    return run(['-c', 'core.quotepath=false', '--literal-pathspecs', ...args], folder)
  }
}

/** The file a tool call wrote, from `root` with `/`; none when there is none or it is outside `root`. */
function relativePathInside(root: string, file: string | undefined): string | undefined {
  const relative = file ? path.relative(root, path.resolve(root, file)) : ''
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative)
    ? relative.replaceAll('\\', '/')
    : undefined
}

/** `--` and the paths git is to look at, or nothing for all of them. */
function pathspecArgs(files: readonly string[] | undefined): string[] {
  return files ? ['--', ...files] : []
}

type LineCounts = { readonly plus: number; readonly minus: number }

/**
 * The commit an agent's files are counted from, and git's numbers of what differs from it. When the commit it began
 * at is gone (a history made anew), it begins again at the head, or no entry would ever be written again.
 */
function diffSinceStart(
  git: GitInFolder,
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

/** The files `git status` lists: those not committed, and of them the ones git does not track yet. */
function uncommittedFiles(
  git: GitInFolder,
  files?: readonly string[]
): { loose: Set<string>; untracked: string[] } {
  const loose = new Set<string>()
  const untracked: string[] = []
  const status = git([
    'status',
    '--porcelain=v1',
    '-z',
    '--untracked-files=all',
    '--no-renames',
    ...pathspecArgs(files),
  ])
  for (const entry of nulSeparated(status)) {
    const file = entry.slice('?? '.length)
    loose.add(file)
    if (entry.startsWith('??')) {
      untracked.push(file)
    }
  }
  return { loose, untracked }
}

/** The lines added and removed of each tracked file, from `git diff --numstat -z`. */
function lineCountsOf(numstat: string): Map<string, LineCounts> {
  const numbers = new Map<string, LineCounts>()
  for (const entry of nulSeparated(numstat)) {
    const [plus = '0', minus = '0', file = ''] = entry.split('\t')
    if (file) {
      numbers.set(file, { plus: Number(plus) || 0, minus: Number(minus) || 0 })
    }
  }
  return numbers
}

const STATE_OF_LETTER: Readonly<Record<string, ChangedFile['state']>> = { A: 'added', D: 'deleted' }

/** Whether each tracked file was added, changed or deleted, from `git diff --name-status -z`: a letter, then its file. */
function fileStatesOf(nameStatus: string): Map<string, ChangedFile['state']> {
  const states = new Map<string, ChangedFile['state']>()
  const named = nulSeparated(nameStatus)
  for (let i = 0; i + 1 < named.length; i += 2) {
    // Both are there: the loop ends one before the last
    states.set(named[i + 1]!, STATE_OF_LETTER[named[i]!] ?? 'changed')
  }
  return states
}

/**
 * What differs in the worktree from the commit the agent began at, of `files` when given: the tracked files by git's
 * numbers, then the files git does not track yet. A file keeps the time it was last seen to change, unless the tool
 * call touched it.
 *
 * @param seen - `touched`: the file the tool call wrote, from the worktree; `before`: the agent's files as last saved.
 */
function changedFilesSince(
  git: GitInFolder,
  since: {
    readonly worktree: string
    readonly start: string
    readonly numstat: string
    readonly files?: readonly string[]
  },
  seen: { readonly before: readonly ChangedFile[]; readonly touched: string | undefined; readonly at: string }
): ChangedFile[] {
  const { loose, untracked } = uncommittedFiles(git, since.files)
  const numbers = lineCountsOf(since.numstat)
  const nameStatus = git([
    'diff',
    '--name-status',
    '-z',
    '--no-renames',
    since.start,
    ...pathspecArgs(since.files),
  ])
  const states = fileStatesOf(nameStatus)
  for (const file of untracked) {
    states.set(file, 'added')
    numbers.set(file, { plus: countLines(path.join(since.worktree, file)), minus: 0 })
  }
  const fileBefore = new Map(
    seen.before.map((file) => {
      return [file.path, file]
    })
  )
  return [...states]
    .map(([file, state]): ChangedFile => {
      const { plus, minus } = numbers.get(file) ?? { plus: 0, minus: 0 }
      const old = fileBefore.get(file)
      const isAsBefore = old?.plus === plus && old.minus === minus && old.state === state && file !== seen.touched
      return { path: file, state, plus, minus, committed: !loose.has(file), at: isAsBefore ? old.at : seen.at }
    })
    .sort((a, b) => {
      return a.path.localeCompare(b.path)
    })
}

/**
 * How many commits the worktree has since `start`, of those that touch `files` when given; none when the start is gone
 * from its history (a rebase).
 */
function countCommitsSince(git: GitInFolder, start: string, files?: readonly string[]): number {
  try {
    return Number(git(['rev-list', '--count', `${start}..HEAD`, ...pathspecArgs(files)]).trim()) || 0
  } catch {
    return 0
  }
}

/** A tool call of an agent, and the agent's row as it was last saved (`before`), none for its first call. */
type CallAndLastRow = { readonly before: AgentActivity | undefined; readonly call: ToolCall }

/** The row of an agent in a worktree of its own as it is now, from git in the worktree and from what the tool call says. */
export function activityInWorktree(
  folders: { readonly mainCheckout: string; readonly worktree: string },
  seen: CallAndLastRow,
  how: { readonly run: RunGit; readonly now?: number }
): AgentActivity {
  const { mainCheckout, worktree } = folders
  const { before, call } = seen
  const at = new Date(how.now ?? Date.now()).toISOString()
  const git = gitIn(worktree, how.run)
  const since = diffSinceStart(git, before?.start)
  const touched = relativePathInside(worktree, call.file)
  return {
    at,
    worktree: path.relative(mainCheckout, worktree).replaceAll('\\', '/'),
    start: since.start,
    ...doingAndDid(before, call, { at, ...(touched ? { touched } : {}) }),
    commits: countCommitsSince(git, since.start),
    files: changedFilesSince(git, { ...since, worktree }, { before: before?.files ?? [], touched, at }),
  }
}

/**
 * The row of an agent that works in the main checkout. Before a tool runs nothing is new of its files, and git is not
 * asked; a row of before its `start` was kept begins now.
 */
export function activityInMainCheckout(
  mainCheckout: string,
  seen: CallAndLastRow,
  how: { readonly run: RunGit; readonly now?: number }
): AgentActivity {
  const { before, call } = seen
  const at = new Date(how.now ?? Date.now()).toISOString()
  if (before?.start && call.before) {
    return { ...before, at, ...doingAndDid(before, call, { at }) }
  }
  const git = gitIn(mainCheckout, how.run)
  const touched = relativePathInside(mainCheckout, call.file)
  const doings = doingAndDid(before, call, { at, ...(touched ? { touched } : {}) })
  const written = mergedWrittenFiles(before, touched ? { written: [touched] } : undefined)
  const byShell = before?.byShell || call.shell ? ({ byShell: true } as const) : {}
  if (written.length === 0) {
    const start = before?.start || git(['rev-parse', 'HEAD']).trim()
    return { at, worktree: '', start, ...doings, commits: 0, files: [], ...byShell }
  }
  const since = { ...diffSinceStart(git, before?.start || undefined, written), files: written }
  return {
    at,
    worktree: '',
    start: since.start,
    ...doings,
    commits: countCommitsSince(git, since.start, written),
    files: changedFilesSince(
      git,
      { ...since, worktree: mainCheckout },
      { before: before?.files ?? [], touched, at }
    ),
    written,
    ...byShell,
  }
}

/**
 * The row of an agent to save, of the row saved before and the one given: the hooks before and after one short
 * command run at the same time, and the one that began first may end last. The row kept (`activityToKeep`), with the
 * files either says were `written`: those of the main checkout are known only so.
 */
export function activityAfterSave(previous: AgentActivity | undefined, saved: AgentActivity): AgentActivity {
  const kept = activityToKeep(previous, saved)
  const written = mergedWrittenFiles(previous, saved)
  return written.length > 0 ? { ...kept, written } : kept
}

/**
 * Of two entries of an agent written at once, the one to keep: one in a worktree over one in the main checkout (a call
 * that shows no worktree is made from the entry before it), else the newer.
 */
function activityToKeep(before: AgentActivity | undefined, entry: AgentActivity): AgentActivity {
  if (before && Boolean(before.worktree) !== Boolean(entry.worktree)) {
    return before.worktree ? before : entry
  }
  return !before || before.at <= entry.at ? entry : before
}

/** The files written of two entries of an agent, each once. */
function mergedWrittenFiles(
  one: Pick<AgentActivity, 'written'> | undefined,
  other: Pick<AgentActivity, 'written'> | undefined
): string[] {
  return [...new Set([...(one?.written ?? []), ...(other?.written ?? [])])].sort()
}
