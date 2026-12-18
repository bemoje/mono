/**
 * What a commit says of the work: a commit whose message has a whole line `Work: <handle>` belongs to that work, and
 * one with a whole line `Task: N` carries subtask N of its plan (`Task: review`, `Task: tests` a later subtask), or the
 * subtask a `commit-placed` event gives it.
 * `readCommitsByWork` runs `git log`; the rest reads what it gives.
 *
 * The lines are read here, not by git's trailer reading: git reads a trailer only from the message's last paragraph,
 * and a commit often ends with a `Co-Authored-By:` paragraph after them.
 */
import type { RunGit } from '../git/runGit'
import type { LaterSubtask } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import type { Work } from './works'
import { workLineOf } from './workNames'

/** How many characters of a commit's sha name it where a person reads it. */
export const SHORT_SHA_LENGTH = 7

/** What parts the commits in the output of `git log` with `COMMIT_LOG_ARGS`. */
export const LOG_RECORD_SEPARATOR = '\u001e'
/** What parts the fields of a commit in that output. */
export const LOG_FIELD_SEPARATOR = '\u001f'
const SUBTASK_LINE_PATTERN = /^Task: (\d+|none|review|tests)$/i

/**
 * The arguments of `git` (not of `git log`: `-c` comes before `log`) whose output `commitsOfLog` reads; the caller
 * adds the range at the end.
 */
const COMMIT_LOG_ARGS: readonly string[] = [
  '-c',
  'core.quotepath=false',
  'log',
  '--no-color',
  '--name-only',
  `--format=${LOG_RECORD_SEPARATOR}%H${LOG_FIELD_SEPARATOR}%P${LOG_FIELD_SEPARATOR}%cI${LOG_FIELD_SEPARATOR}%s${LOG_FIELD_SEPARATOR}%b${LOG_FIELD_SEPARATOR}`,
]

/** What a commit's `Task:` line names. */
export type CommitSubtask = number | 'none' | LaterSubtask

export type Commit = {
  readonly sha: string
  readonly subject: string
  /** When it was committed, ISO. */
  readonly at: string
  /** The work its `Work:` line names. */
  readonly work?: string
  /** The number or later subtask its `Task:` line names; `'none'` when the line says none; nothing when it has no such line. */
  readonly subtask?: CommitSubtask
  /** Its subtask was given by a `commit-placed` event, not by its message. */
  readonly placed?: true
  readonly files: readonly string[]
  readonly merge: boolean
}

/** The commits that name a work, newest first, by the work; none when git does not say. */
export function readCommitsByWork(
  mainCheckout: string,
  works: readonly Work[],
  run: RunGit
): Map<string, Commit[]> {
  const byWork = new Map<string, Commit[]>()
  if (works.length === 0) {
    return byWork
  }
  // ISO texts of one shape sort as times
  const oldest = works
    .map((work) => {
      return work.openedAt
    })
    .sort()[0]
  let logged: string
  try {
    logged = run([...COMMIT_LOG_ARGS, '--all', `--since=${oldest}`, '--grep=^Work: w-[0-9]'], mainCheckout)
  } catch {
    return byWork
  }
  for (const commit of commitsOfLog(logged)) {
    if (commit.work) {
      byWork.set(commit.work, [...(byWork.get(commit.work) ?? []), commit])
    }
  }
  return byWork
}

/** The files the commits changed, each once, sorted; a merge changes none of its own. */
export function filesOfCommits(commits: readonly Commit[]): string[] {
  const changed = commits.flatMap((commit) => {
    return commit.merge ? [] : commit.files
  })
  return [...new Set(changed)].sort()
}

/** The commits in the output of `git log` run with `COMMIT_LOG_ARGS`, newest first as git gave them. */
export function commitsOfLog(logOutput: string): Commit[] {
  return logOutput
    .split(LOG_RECORD_SEPARATOR)
    .filter((record) => {
      return record.trim()
    })
    .map(commitOfRecord)
}

/** The commit of one record of the log: its fields, then its files. */
function commitOfRecord(record: string): Commit {
  const [sha = '', parents = '', at = '', subject = '', body = '', filesText = ''] =
    record.split(LOG_FIELD_SEPARATOR)
  const subtask = subtaskLineOf(body)
  const work = workLineOf(body)?.handle
  const isMerge = parents.trim().split(/\s+/).filter(Boolean).length > 1
  return {
    sha,
    subject,
    at: isoTimeOf(at),
    ...(work === undefined ? {} : { work }),
    ...(subtask === undefined ? {} : { subtask }),
    files: filesText
      .split(/\r?\n/)
      .map((file) => {
        return file.trim()
      })
      .filter(Boolean),
    merge: isMerge,
  }
}

/** The last whole line of the body that reads `Task: <number>`, `none`, `review` or `tests`; a mention inside a sentence is not one. */
function subtaskLineOf(body: string): CommitSubtask | undefined {
  let subtask: CommitSubtask | undefined
  for (const line of body.split(/\r?\n/)) {
    const value = SUBTASK_LINE_PATTERN.exec(line.trim())?.[1]?.toLowerCase()
    if (value) {
      // The cast holds because the pattern takes only digits or one of these words
      subtask = /^\d+$/.test(value) ? Number(value) : (value as Exclude<CommitSubtask, number>)
    }
  }
  return subtask
}

/** A time git printed, as the ISO text the events have (UTC), so that the two compare as texts; empty when it is none. */
function isoTimeOf(time: string): string {
  const at = new Date(time.trim())
  return Number.isNaN(at.getTime()) ? '' : at.toISOString()
}

/** The commits with the subtask each one's newest `commit-placed` of `events` gives it, when its message has no `Task:` line. */
export function withPlacedSubtasks(commits: readonly Commit[], events: readonly WrittenEvent[]): Commit[] {
  return commits.map((commit) => {
    const placing = events.findLast((event) => {
      return event.type === 'commit-placed' && commit.sha.startsWith(event.commit)
    })
    return commit.subtask === undefined && placing?.type === 'commit-placed'
      ? { ...commit, subtask: placing.task ?? 'none', placed: true }
      : commit
  })
}

/** The commits that should name a subtask and do not: no `Task:` line, and not a merge. */
export function commitsWithNoSubtask(commits: readonly Commit[]): Commit[] {
  return commits.filter((commit) => {
    return commit.subtask === undefined && !commit.merge
  })
}
