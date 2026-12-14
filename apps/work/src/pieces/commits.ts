/**
 * What a commit says of the work: a commit whose message has a whole line `Work: <handle>` belongs to that piece, and
 * one with a whole line `Task: N` carries task N of its plan (`Task: review`, `Task: tests` a step after them), or the
 * task a `commit-placed` event gives it.
 * `readCommitsByPiece` runs `git log`; the rest reads what it gives.
 *
 * The lines are read here, not by git's trailer reading: git reads a trailer only from the message's last paragraph,
 * and a commit often ends with a `Co-Authored-By:` paragraph after them.
 */
import type { RunGit } from '../git/runGit'
import type { AfterTaskStep } from '../events/workEvent'
import type { WorkEvent } from '../events/workEvent'
import type { Piece } from './pieces'
import { workLineOf } from './pieceNames'

/** How many characters of a commit's sha name it where a person reads it. */
export const SHORT_SHA_LENGTH = 7

/** What parts the commits in the output of `git log` with `COMMIT_LOG_ARGS`. */
export const LOG_RECORD_SEPARATOR = '\u001e'
/** What parts the fields of a commit in that output. */
export const LOG_FIELD_SEPARATOR = '\u001f'
const TASK_LINE_PATTERN = /^Task: (\d+|none|review|tests)$/i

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
export type CommitTask = number | 'none' | AfterTaskStep

export type PieceCommit = {
  readonly sha: string
  readonly subject: string
  /** When it was committed, ISO. */
  readonly at: string
  /** The piece of work its `Work:` line names. */
  readonly work?: string
  /** The number or step its `Task:` line names; `'none'` when the line says none; nothing when it has no such line. */
  readonly task?: CommitTask
  /** Its task was given by a `commit-placed` event, not by its message. */
  readonly placed?: true
  readonly files: readonly string[]
  readonly merge: boolean
}

/** The commits that name a piece of work, newest first, by the piece; none when git does not say. */
export function readCommitsByPiece(
  mainCheckout: string,
  pieces: readonly Piece[],
  run: RunGit
): Map<string, PieceCommit[]> {
  const byPiece = new Map<string, PieceCommit[]>()
  if (pieces.length === 0) {
    return byPiece
  }
  // ISO texts of one shape sort as times
  const oldest = pieces
    .map((piece) => {
      return piece.openedAt
    })
    .sort()[0]
  let logged: string
  try {
    logged = run([...COMMIT_LOG_ARGS, '--all', `--since=${oldest}`, '--grep=^Work: w-[0-9]'], mainCheckout)
  } catch {
    return byPiece
  }
  for (const commit of commitsOfLog(logged)) {
    if (commit.work) {
      byPiece.set(commit.work, [...(byPiece.get(commit.work) ?? []), commit])
    }
  }
  return byPiece
}

/** The files the commits changed, each once, sorted; a merge changes none of its own. */
export function filesOfCommits(commits: readonly PieceCommit[]): string[] {
  const changed = commits.flatMap((commit) => {
    return commit.merge ? [] : commit.files
  })
  return [...new Set(changed)].sort()
}

/** The commits in the output of `git log` run with `COMMIT_LOG_ARGS`, newest first as git gave them. */
export function commitsOfLog(logOutput: string): PieceCommit[] {
  return logOutput
    .split(LOG_RECORD_SEPARATOR)
    .filter((record) => {
      return record.trim()
    })
    .map(commitOfRecord)
}

/** The commit of one record of the log: its fields, then its files. */
function commitOfRecord(record: string): PieceCommit {
  const [sha = '', parents = '', at = '', subject = '', body = '', filesText = ''] =
    record.split(LOG_FIELD_SEPARATOR)
  const task = taskLineOf(body)
  const work = workLineOf(body)?.handle
  const isMerge = parents.trim().split(/\s+/).filter(Boolean).length > 1
  return {
    sha,
    subject,
    at: isoTimeOf(at),
    ...(work === undefined ? {} : { work }),
    ...(task === undefined ? {} : { task }),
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
function taskLineOf(body: string): CommitTask | undefined {
  let task: CommitTask | undefined
  for (const line of body.split(/\r?\n/)) {
    const value = TASK_LINE_PATTERN.exec(line.trim())?.[1]?.toLowerCase()
    if (value) {
      // The cast holds because the pattern takes only digits or one of these words
      task = /^\d+$/.test(value) ? Number(value) : (value as Exclude<CommitTask, number>)
    }
  }
  return task
}

/** A time git printed, as the ISO text the events have (UTC), so that the two compare as texts; empty when it is none. */
function isoTimeOf(time: string): string {
  const at = new Date(time.trim())
  return Number.isNaN(at.getTime()) ? '' : at.toISOString()
}

/** The commits with the task each one's newest `commit-placed` of `events` gives it, when its message has no `Task:` line. */
export function withPlacedTasks(commits: readonly PieceCommit[], events: readonly WorkEvent[]): PieceCommit[] {
  return commits.map((commit) => {
    const placing = events.findLast((event) => {
      return event.type === 'commit-placed' && commit.sha.startsWith(event.commit)
    })
    return commit.task === undefined && placing?.type === 'commit-placed'
      ? { ...commit, task: placing.task ?? 'none', placed: true }
      : commit
  })
}

/** The commits that should name a task and do not: no `Task:` line, and not a merge. */
export function commitsWithNoTask(commits: readonly PieceCommit[]): PieceCommit[] {
  return commits.filter((commit) => {
    return commit.task === undefined && !commit.merge
  })
}
