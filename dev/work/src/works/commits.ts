import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from './workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { taskLineOf } from './workNames'
import { workLineOf } from './workNames'
import { getOrCreate } from '@bemoje/object/getOrCreate'
import type { GitQuery } from '../git/gitQuery'
import { answerOf } from '../git/gitQuery'

/** How many characters of a commit's sha name it where a person reads it. */
export const SHORT_SHA_LENGTH = 7

/** What parts the commits in the output of the log. */
export const LOG_RECORD_SEPARATOR = '\u001e'
/** What parts the fields of a commit in that output. */
export const LOG_FIELD_SEPARATOR = '\u001f'
const SUBTASK_LINE_PATTERN = /^Subtask: (\d+|none)$/i
const PULL_REQUEST_SUBJECT_PATTERN = /^Merge pull request #(\d+) from [^/\s]+\/(\S+)$/
// The subject GitHub gives the merge of a pull request, and git that of a
// branch, with the branch merged
const MERGE_SUBJECT_PATTERN =
  /^Merge (?:pull request #\d+ from [^/\s]+\/(?<pulled>\S+)|(?:remote-tracking )?branch '(?:origin\/)?(?<merged>[^']+)'(?: into \S+)?)$/

// The arguments of git itself, as -c comes before log. The range is added at
// the end.
const COMMIT_LOG_ARGS: readonly string[] = [
  '-c',
  'core.quotepath=false',
  'log',
  '--no-color',
  '--name-only',
  `--format=${LOG_RECORD_SEPARATOR}%H${LOG_FIELD_SEPARATOR}%T${LOG_FIELD_SEPARATOR}%P${LOG_FIELD_SEPARATOR}%cI${LOG_FIELD_SEPARATOR}%s${LOG_FIELD_SEPARATOR}%b${LOG_FIELD_SEPARATOR}`,
]

/** What a commit's `Subtask:` line names. */
export type CommitSubtask = number | 'none'

/**
 * A commit whose message has a whole line `Work: <handle>` belongs to that work, and one with a whole line
 * `Subtask: N` carries that subtask of its definition; one with a whole line `Task: <handle>` belongs to that task.
 */
export type Commit = {
  readonly sha: string
  /** The sha of its tree: what it holds, whatever its message and its parents. */
  readonly tree: string
  /** The shas of its parents, the first the commit it was made on. */
  readonly parents: readonly string[]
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
  /** The merge commits that have it as first parent; only a gate pass with no tree asks. */
  readonly merges?: readonly string[]
}

/**
 * What asks git for the commits of every branch since the oldest of `items` was opened, newest first and each before its
 * parents; none with no item, or when git does not say.
 */
export function commitsQuery(items: readonly WorkOrTask[]): GitQuery<Commit[]> {
  // ISO texts of one shape sort as times
  const oldest = items
    .map((item) => {
      return item.openedAt
    })
    .sort()[0]
  const args = oldest ? [...COMMIT_LOG_ARGS, '--all', '--date-order', `--since=${oldest}`] : undefined
  return { ...(args ? { args } : {}), read: commitsOfLog, none: [] }
}

/** The commits that query gives, git waited for. */
export function readCommits(mainCheckout: string, items: readonly WorkOrTask[], run: RunGit): Commit[] {
  return answerOf(commitsQuery(items), mainCheckout, run)
}

/** The commits that name a work or a task, by its handle, in the order of `commits`. */
export function commitsByHandle(commits: readonly Commit[]): Map<string, Commit[]> {
  const byHandle = new Map<string, Commit[]>()
  const mergesOf = mergesByFirstParent(commits)
  for (const commit of commits) {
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

/** The commit at the tip of a branch. */
export type BranchTip = Pick<Commit, 'sha' | 'tree'>

/**
 * What asks git for the newest commit of the branch of each handle, the local one or origin's, the local one of two made
 * in the same second; none for a handle with no branch, or when git does not say.
 */
export function branchTipsQuery(handles: readonly string[]): GitQuery<Map<string, BranchTip>> {
  const refs = handles.flatMap((handle) => {
    return [`refs/heads/${handle}`, `refs/remotes/origin/${handle}`]
  })
  // The last --sort is the first key. Oldest first, so that the newest of a
  // handle is the one the map keeps
  const args = [
    'for-each-ref',
    '--format=%(objectname) %(tree) %(refname)',
    '--sort=-refname',
    '--sort=committerdate',
    ...refs,
  ]
  // With no pattern git would list every ref
  return { ...(handles.length > 0 ? { args } : {}), read: branchTipsOf, none: new Map() }
}

/** The tips that query gives, git waited for. */
export function readBranchTips(
  mainCheckout: string,
  handles: readonly string[],
  run: RunGit
): Map<string, BranchTip> {
  return answerOf(branchTipsQuery(handles), mainCheckout, run)
}

function branchTipsOf(listed: string): Map<string, BranchTip> {
  return new Map(
    listed
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [sha = '', tree = '', ref = ''] = line.split(' ')
        return [ref.replace(/^refs\/(heads|remotes\/origin)\//, ''), { sha, tree }]
      })
  )
}

/**
 * The tip the branch of the handle had when it was merged, by the newest merge commit whose subject names it; none
 * when there is none, or it does not hold the newest commit of the work.
 */
export function mergedTipOf(
  handle: string,
  /** The newest commit of the work. */
  newest: Commit,
  /** Newest first. */
  commits: readonly Commit[]
): BranchTip | undefined {
  const merge = commits.find((commit) => {
    const branch = MERGE_SUBJECT_PATTERN.exec(commit.subject)?.groups
    return commit.merge && (branch?.pulled ?? branch?.merged) === handle
  })
  return [newest, ...descendantsOf(newest.sha, commits)].find((commit) => {
    return commit.sha === merge?.parents[1]
  })
}

/** The number of the pull request of a work that GitHub's merge commit of it names, when there is one. */
export function mergedPullRequestOf(handle: string, commits: readonly Commit[]): number | undefined {
  for (const commit of commits) {
    const merged = commit.merge ? PULL_REQUEST_SUBJECT_PATTERN.exec(commit.subject) : undefined
    if (merged?.[2] === handle) {
      return Number(merged[1])
    }
  }
  return undefined
}

/**
 * The commit at the tip of a work's branch: the one of its commits, when it names the work, else one with no parents,
 * so that a gate pass with no tree on the commit before it is not of it.
 */
export function branchTipCommit(tip: BranchTip, commits: readonly Commit[]): Commit {
  const named = commits.find((commit) => {
    return commit.sha === tip.sha
  })
  return named ?? { ...tip, parents: [], subject: '', at: '', files: [], merge: false }
}

function mergesByFirstParent(commits: readonly Commit[]): Map<string, string[]> {
  const byParent = new Map<string, string[]>()
  for (const commit of commits) {
    const [firstParent] = commit.parents
    if (commit.merge && firstParent) {
      getOrCreate(byParent, firstParent, () => {
        return []
      }).push(commit.sha)
    }
  }
  return byParent
}

/** Those of `commits`, each before its parents, that have the commit `sha` as an ancestor, oldest first. */
export function descendantsOf(sha: string, commits: readonly Commit[]): Commit[] {
  const holding = new Set([sha])
  return commits.toReversed().filter((commit) => {
    const isHolding = commit.parents.some((parent) => {
      return holding.has(parent)
    })
    if (isHolding) {
      holding.add(commit.sha)
    }
    return isHolding
  })
}

/** The files the commits changed, each once, sorted; a merge changes none of its own. */
export function filesOfCommits(commits: readonly Commit[]): string[] {
  const changed = commits.flatMap((commit) => {
    return commit.merge ? [] : commit.files
  })
  return [...new Set(changed)].sort()
}

/**
 * The commits in the output of `git log`, run with the arguments used here, newest first as git gave them. The `Work:`,
 * `Task:` and `Subtask:` lines are read from the whole message, not by git's trailer reading: git reads a trailer only
 * from the message's last paragraph, and a commit often ends with a `Co-Authored-By:` paragraph after them.
 */
export function commitsOfLog(logOutput: string): Commit[] {
  return logOutput
    .split(LOG_RECORD_SEPARATOR)
    .filter((record) => {
      return record.trim()
    })
    .map(commitOfRecord)
}

// A record of the log holds the fields, then the files
function commitOfRecord(record: string): Commit {
  const [sha = '', tree = '', parentsText = '', at = '', subject = '', body = '', filesText = ''] =
    record.split(LOG_FIELD_SEPARATOR)
  const parents = parentsText.trim().split(/\s+/).filter(Boolean)
  const merge = parents.length > 1
  const work = workLineOf(body)?.handle
  const task = work === undefined ? taskLineOf(body) : undefined
  return {
    sha,
    tree,
    parents,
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

// The last whole line `Subtask: N|none` counts; a mention inside a sentence
// does not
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

// As the ISO text the events have (UTC), so that the two compare as texts;
// empty when git printed no time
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
