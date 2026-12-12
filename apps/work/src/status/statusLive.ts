/**
 * What the agents at work are doing, for the site (README, "Agents"): which files each has changed and what it did
 * last. It changes every few seconds, far more often than an event is recorded, so it has a table of its own, `live`,
 * one row an agent.
 *
 * - An agent's row is written only by the hook that runs for that agent's own tool calls (../hooks/agentToolCall.ts).
 *   Two of them can run at once (before and after a short command, or calls made side by side): the newer entry is kept.
 * - An agent's files are what differs between the commit its worktree stood at when it was first seen and its working
 *   tree now, as git says it; one is committed when `git status` no longer lists it. An agent that works in the main
 *   checkout has no files of its own to tell apart from the lead's: its entry says only what it is doing.
 * - Of a shell command only its description is kept, never the command: a command may hold a secret, and this is read
 *   by a page.
 */
import type { RunGit } from '../git/runGit'
import fs from 'node:fs'
import { hasWorkDb } from '../events/workDb'
import { inWriteTransaction } from '../events/workDb'
import path from 'node:path'
import { withWorkDb } from '../events/workDb'

/** An entry not written for this long is left out and its file removed. */
const KEPT_MS = 7 * 24 * 60 * 60 * 1000
/** A new file larger than this is not read to count its lines. */
const COUNTED_BYTES = 512 * 1024

export type LiveFile = {
  /** From the worktree's root, with `/`. */
  readonly path: string
  readonly state: 'added' | 'changed' | 'deleted'
  readonly plus: number
  readonly minus: number
  readonly committed: boolean
  /** When it was last seen to change. */
  readonly at: string
}

export type LiveAgent = {
  /** When this entry was written: the agent's last sign of life. */
  readonly at: string
  /** Its worktree, from the main checkout, with `/`; empty for one that works in the main checkout. */
  readonly worktree: string
  /** The commit its worktree stood at when it was first seen; empty for one that works in the main checkout. */
  readonly start: string
  /** What it is doing: begun and not yet over (a shell command's description). */
  readonly doing?: { readonly what: string; readonly since: string }
  /** What it did last. */
  readonly did?: { readonly what: string; readonly at: string }
  readonly commits: number
  readonly files: readonly LiveFile[]
}

/** What a tool call says of the agent's doings: begun (`before` the tool ran) or over. */
export type ToolCall = {
  readonly before: boolean
  readonly tool: string
  /** The file a file tool wrote, absolute or from the worktree. */
  readonly file?: string
  /** A shell command's description, never the command. */
  readonly description?: string
}

const lines = (said: string) => {
  return said.split('\0').filter(Boolean)
}

/** The lines of a new file, or 0 when it is large, gone or not text. */
function linesOf(file: string): number {
  try {
    if (fs.statSync(file).size > COUNTED_BYTES) {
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
function doingsOf(
  before: LiveAgent | undefined,
  call: ToolCall,
  when: { readonly at: string; readonly touched?: string }
): Pick<LiveAgent, 'doing' | 'did'> {
  const fallback = call.description ?? `a ${call.tool} call`
  if (call.before) {
    return { doing: { what: fallback, since: when.at }, ...(before?.did ? { did: before.did } : {}) }
  }
  return { did: { what: when.touched ? `edited ${when.touched}` : fallback, at: when.at } }
}

/** The entry of an agent that works in the main checkout: what it is doing, and no files. */
export function liveEntryInMainCheckout(
  before: LiveAgent | undefined,
  call: ToolCall,
  now = new Date()
): LiveAgent {
  const at = now.toISOString()
  return { at, worktree: '', start: '', ...doingsOf(before, call, { at }), commits: 0, files: [] }
}

type Git = (args: readonly string[]) => string
type FileNumbers = { readonly plus: number; readonly minus: number }

/**
 * The commit an agent's files are counted from, and git's numbers of what differs from it. When the commit it began
 * at is gone (a history made anew), it begins again at the head, or no entry would ever be written again.
 */
function startAndNumstat(git: Git, startBefore: string | undefined): { start: string; numstat: string } {
  const head = () => {
    return git(['rev-parse', 'HEAD']).trim()
  }
  const numstatSince = (start: string) => {
    return { start, numstat: git(['diff', '--numstat', '-z', '--no-renames', start]) }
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
function looseFiles(git: Git): { loose: Set<string>; untracked: string[] } {
  const loose = new Set<string>()
  const untracked: string[] = []
  for (const entry of lines(git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames']))) {
    const file = entry.slice('?? '.length)
    loose.add(file)
    if (entry.startsWith('??')) {
      untracked.push(file)
    }
  }
  return { loose, untracked }
}

/** The lines added and removed of each tracked file, from `git diff --numstat -z`. */
function numbersOf(numstat: string): Map<string, FileNumbers> {
  const numbers = new Map<string, FileNumbers>()
  for (const entry of lines(numstat)) {
    const [plus = '0', minus = '0', file = ''] = entry.split('\t')
    if (file) {
      numbers.set(file, { plus: Number(plus) || 0, minus: Number(minus) || 0 })
    }
  }
  return numbers
}

const STATE_OF_LETTER: Readonly<Record<string, LiveFile['state']>> = { A: 'added', D: 'deleted' }

/** Whether each tracked file was added, changed or deleted, from `git diff --name-status -z`: a letter, then its file. */
function statesOf(nameStatus: string): Map<string, LiveFile['state']> {
  const states = new Map<string, LiveFile['state']>()
  const named = lines(nameStatus)
  for (let i = 0; i + 1 < named.length; i += 2) {
    // Both are there: the loop ends one before the last
    states.set(named[i + 1]!, STATE_OF_LETTER[named[i]!] ?? 'changed')
  }
  return states
}

/**
 * What differs in the worktree from the commit the agent began at: the tracked files by git's numbers, then the files
 * git does not track yet. A file keeps the time it was last seen to change, unless the tool call touched it.
 */
function changedFiles(
  git: Git,
  worktree: string,
  since: { readonly start: string; readonly numstat: string },
  seen: { readonly before: readonly LiveFile[]; readonly touched: string | undefined; readonly at: string }
): LiveFile[] {
  const { loose, untracked } = looseFiles(git)
  const numbers = numbersOf(since.numstat)
  const states = statesOf(git(['diff', '--name-status', '-z', '--no-renames', since.start]))
  for (const file of untracked) {
    states.set(file, 'added')
    numbers.set(file, { plus: linesOf(path.join(worktree, file)), minus: 0 })
  }
  const fileBefore = new Map(
    seen.before.map((file) => {
      return [file.path, file]
    })
  )
  return [...states]
    .map(([file, state]): LiveFile => {
      const { plus, minus } = numbers.get(file) ?? { plus: 0, minus: 0 }
      const old = fileBefore.get(file)
      const isAsBefore = old?.plus === plus && old.minus === minus && old.state === state && file !== seen.touched
      return { path: file, state, plus, minus, committed: !loose.has(file), at: isAsBefore ? old.at : seen.at }
    })
    .sort((a, b) => {
      return a.path.localeCompare(b.path)
    })
}

/** How many commits the worktree has since `start`; none when the start is gone from its history (a rebase). */
function commitsSince(git: Git, start: string): number {
  try {
    return Number(git(['rev-list', '--count', `${start}..HEAD`]).trim()) || 0
  } catch {
    return 0
  }
}

/** The entry of an agent in a worktree of its own as it is now, from git in the worktree and from what the tool call says. */
export function liveEntry(
  folders: { readonly main: string; readonly worktree: string },
  before: LiveAgent | undefined,
  call: ToolCall,
  how: { readonly run: RunGit; readonly now?: Date }
): LiveAgent {
  const { main, worktree } = folders
  const at = (how.now ?? new Date()).toISOString()
  const git: Git = (args) => {
    return how.run(['-c', 'core.quotepath=false', ...args], worktree)
  }
  const since = startAndNumstat(git, before?.start)
  const touched = call.file
    ? path.relative(worktree, path.resolve(worktree, call.file)).replaceAll('\\', '/')
    : undefined
  return {
    at,
    worktree: path.relative(main, worktree).replaceAll('\\', '/'),
    start: since.start,
    ...doingsOf(before, call, { at, ...(touched ? { touched } : {}) }),
    commits: commitsSince(git, since.start),
    files: changedFiles(git, worktree, since, { before: before?.files ?? [], touched, at }),
  }
}

function entryOf(row: Record<string, unknown> | undefined): LiveAgent | undefined {
  return row === undefined ? undefined : (JSON.parse(String(row.entry)) as LiveAgent)
}

/** An agent's entry as it was last written, or none. */
export function readLive(main: string, agent: string): LiveAgent | undefined {
  if (!hasWorkDb(main)) {
    return undefined
  }
  return withWorkDb(main, (db) => {
    return entryOf(db.prepare('SELECT entry FROM live WHERE agent = ?').get(agent))
  })
}

/** Every agent's entry, by agent: what the site shows of the agents at work. */
export function readAllLive(main: string): Record<string, LiveAgent> {
  if (!hasWorkDb(main)) {
    return {}
  }
  return withWorkDb(main, (db) => {
    const rows = db.prepare('SELECT agent, entry FROM live ORDER BY agent').all()
    return Object.fromEntries(
      rows.map((row) => {
        return [String(row.agent), JSON.parse(String(row.entry)) as LiveAgent]
      })
    )
  })
}

/**
 * Writes an agent's entry, and removes every entry not written for a week before `now`. An entry newer than the one
 * given stays: the hooks before and after one short command of an agent run at the same time, and the one that began
 * first (before the command) may end last.
 */
export function writeLive(main: string, agent: string, entry: LiveAgent, now = Date.now()): void {
  withWorkDb(main, (db) => {
    inWriteTransaction(db, () => {
      const before = entryOf(db.prepare('SELECT entry FROM live WHERE agent = ?').get(agent))
      if (!before || before.at <= entry.at) {
        db.prepare(
          'INSERT INTO live (agent, entry) VALUES (?, ?) ON CONFLICT (agent) DO UPDATE SET entry = excluded.entry'
        ).run(agent, JSON.stringify(entry))
      }
      const oldest = new Date(now - KEPT_MS).toISOString()
      db.prepare("DELETE FROM live WHERE json_extract(entry, '$.at') < ?").run(oldest)
    })
  })
}
