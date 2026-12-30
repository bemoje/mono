/**
 * What a commit says of a work or a task: a commit whose message has a whole line `Work: <handle>` belongs to that
 * work, and one with a whole line `Subtask: N` carries subtask N of its definition, or the subtask a `commit-placed`
 * event gives it; a merge commit carries none. A commit with a whole line `Task: <handle>` belongs to that task.
 * `readCommitsByHandle` and `readBranchTips` run git; the rest reads what they give.
 *
 * The lines are read here, not by git's trailer reading: git reads a trailer only from the message's last paragraph,
 * and a commit often ends with a `Co-Authored-By:` paragraph after them.
 */
import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from './workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { taskLineOf } from './workNames'
import { workLineOf } from './workNames'
import { getOrCreate } from '@bemoje/object/getOrCreate'

/** How many characters of a commit's sha name it where a person reads it. */
export const SHORT_SHA_LENGTH = 7

/** What parts the commits in the output of `git log` with `COMMIT_LOG_ARGS`. */
export const LOG_RECORD_SEPARATOR = '\u001e'
/** What parts the fields of a commit in that output. */
export const LOG_FIELD_SEPARATOR = '\u001f'
const SUBTASK_LINE_PATTERN = /^Subtask: (\d+|none)$/i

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

/** What a commit's `Subtask:` line names. */
export type CommitSubtask = number | 'none'

export type Commit = {
  readonly sha: string
  /** Its first parent: the commit a gate that ran before it was made ran on. */
  readonly parent?: string
  readonly subject: string
  /** When it was committed, ISO. */
  readonly at: string
  /** The work its `Work:` line names. */
  readonly work?: string
  /** The task its `Task: <handle>` line names, when it names no work. */
  readonly task?: string
  /** The subtask its `Subtask:` line names, `'none'` when it says none; nothing with no such line, and for a merge. */
  readonly subtask?: CommitSubtask
  /** Its subtask was given by a `commit-placed` event, not by its message. */
  readonly placed?: true
  readonly files: readonly string[]
  readonly merge: boolean
  /** The merge commits that have it as first parent (a `git merge origin/dev` in its worktree): none a child commit. */
  readonly merges?: readonly string[]
}

/** The commits that name a work or a task, newest first, by its handle; none when git does not say. */
export function readCommitsByHandle(
  mainCheckout: string,
  items: readonly WorkOrTask[],
  run: RunGit
): Map<string, Commit[]> {
  const byHandle = new Map<string, Commit[]>()
  if (items.length === 0) {
    return byHandle
  }
  // ISO texts of one shape sort as times
  const oldest = items
    .map((item) => {
      return item.openedAt
    })
    .sort()[0]
  let logged: string
  let loggedMerges: string
  try {
    const greps = ['--grep=^Work: w-[0-9]', '--grep=^Task: t-[0-9]']
    const since = [...COMMIT_LOG_ARGS, '--all', `--since=${oldest}`]
    logged = run([...since, ...greps], mainCheckout)
    loggedMerges = run([...since, '--merges'], mainCheckout)
  } catch {
    return byHandle
  }
  const mergesOf = mergesByFirstParent(commitsOfLog(loggedMerges))
  for (const commit of commitsOfLog(logged)) {
    const handle = commit.work ?? commit.task
    const merges = mergesOf.get(commit.sha)
    if (handle) {
      getOrCreate(byHandle, handle, () => {
        return []
      }).push(merges ? { ...commit, merges } : commit)
    }
  }
  return byHandle
}

/**
 * The newest commit of the branch of each handle, the local one or origin's, the local one of two made in the same
 * second; none for a handle with no branch, or when git does not say.
 */
export function readBranchTips(
  mainCheckout: string,
  handles: readonly string[],
  run: RunGit
): Map<string, string> {
  // With no pattern git would list every ref
  if (handles.length === 0) {
    return new Map()
  }
  const refs = handles.flatMap((handle) => {
    return [`refs/heads/${handle}`, `refs/remotes/origin/${handle}`]
  })
  // The last --sort is the first key. Oldest first, so that the newest of a handle is the one the map keeps
  const args = [
    'for-each-ref',
    '--format=%(objectname) %(refname)',
    '--sort=-refname',
    '--sort=committerdate',
    ...refs,
  ]
  let listed: string
  try {
    listed = run(args, mainCheckout)
  } catch {
    return new Map()
  }
  return new Map(
    listed
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [sha = '', ref = ''] = line.split(' ')
        return [ref.replace(/^refs\/(heads|remotes\/origin)\//, ''), sha]
      })
  )
}

/**
 * The commit `sha` at the tip of a work's branch: the one of its commits, when it names the work, else one with no
 * parent, as nothing says that a gate run before it saw what it holds.
 */
export function branchTipCommit(sha: string, commits: readonly Commit[]): Commit {
  const named = commits.find((commit) => {
    return commit.sha === sha
  })
  return named ?? { sha, subject: '', at: '', files: [], merge: false }
}

/** The shas of the merge commits among `commits`, by the sha of the first parent of each; an ordinary commit is none. */
function mergesByFirstParent(commits: readonly Commit[]): Map<string, string[]> {
  const byParent = new Map<string, string[]>()
  for (const commit of commits) {
    if (commit.merge && commit.parent) {
      getOrCreate(byParent, commit.parent, () => {
        return []
      }).push(commit.sha)
    }
  }
  return byParent
}

/** Whether one of the commits `shas` has the commit `ancestor` as an ancestor. One that git no longer has does not. */
export function hasDescendantAmong(
  shas: readonly string[],
  ancestor: string,
  git: { readonly run: RunGit; readonly mainCheckout: string }
): boolean {
  if (shas.length === 0) {
    return false
  }
  const args = ['rev-list', '--ignore-missing', '--ancestry-path', ...shas, `^${ancestor}`]
  const descendants = new Set(git.run(args, git.mainCheckout).split(/\r?\n/))
  return shas.some((sha) => {
    return descendants.has(sha)
  })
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
  const [sha = '', parentsText = '', at = '', subject = '', body = '', filesText = ''] =
    record.split(LOG_FIELD_SEPARATOR)
  const parents = parentsText.trim().split(/\s+/).filter(Boolean)
  const merge = parents.length > 1
  const work = workLineOf(body)?.handle
  const task = work === undefined ? taskLineOf(body) : undefined
  return {
    sha,
    ...(parents[0] ? { parent: parents[0] } : {}),
    subject,
    at: isoTimeOf(at),
    ...(work === undefined ? {} : { work }),
    ...(task === undefined ? {} : { task }),
    ...(work === undefined || merge ? {} : subtaskOfBody(body)),
    files: filesText
      .split(/\r?\n/)
      .map((file) => {
        return file.trim()
      })
      .filter(Boolean),
    merge,
  }
}

/** The subtask a work's commit names: its last whole line `Subtask: N|none`; a mention inside a sentence is not one. */
function subtaskOfBody(body: string): Pick<Commit, 'subtask'> {
  let subtask: CommitSubtask | undefined
  for (const line of body.split(/\r?\n/)) {
    const value = SUBTASK_LINE_PATTERN.exec(line.trim())?.[1]?.toLowerCase()
    if (value) {
      subtask = value === 'none' ? 'none' : Number(value)
    }
  }
  return subtask === undefined ? {} : { subtask }
}

/** A time git printed, as the ISO text the events have (UTC), so that the two compare as texts; empty when it is none. */
function isoTimeOf(time: string): string {
  const at = new Date(time.trim())
  return Number.isNaN(at.getTime()) ? '' : at.toISOString()
}

/** The commits, each that is no merge and names no subtask with the one its newest `commit-placed` gives it. */
export function withPlacedSubtasks(commits: readonly Commit[], events: readonly WrittenEvent[]): Commit[] {
  return commits.map((commit) => {
    const placing = events.findLast((event) => {
      return event.type === 'commit-placed' && commit.sha.startsWith(event.commit)
    })
    return commit.subtask === undefined && !commit.merge && placing?.type === 'commit-placed'
      ? { ...commit, subtask: placing.subtask ?? 'none', placed: true }
      : commit
  })
}

/** The commits that should name a subtask and do not: no `Subtask:` line, and not a merge. */
export function commitsWithNoSubtask(commits: readonly Commit[]): Commit[] {
  return commits.filter((commit) => {
    return commit.subtask === undefined && !commit.merge
  })
}
