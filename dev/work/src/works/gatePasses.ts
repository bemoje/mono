import type { Commit } from './commits'
import { GATES } from '../events/writtenEvent'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import type { Gate } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'

export type GatePass = Extract<WrittenEvent, { readonly type: 'gate-passed' }>

const SECOND_MS = secondsToMs(1)

/**
 * The passes of a work or a task, oldest first. A pass names no work: it ran on a commit. It is of a work or task when
 * it ran on one of its commits, on a merge commit of that commit, or on that commit's first parent before the commit
 * was made (a gate runs on the working tree, before the commit). A merge commit has none of its parent: the gate there
 * did not see the merged tree. A pass on another branch, or on a later ordinary commit, is of none of them.
 */
export function gatePassesOf(
  commits: readonly Commit[],
  events: readonly WrittenEvent[],
  /** ISO; only passes after it. */
  since = ''
): GatePass[] {
  return events.filter((event): event is GatePass => {
    return (
      event.type === 'gate-passed' &&
      event.at > since &&
      commits.some((commit) => {
        return isPassOf(event, commit)
      })
    )
  })
}

/**
 * The newest pass of the gate asked for, or of one that runs more, on the newest of `commits` or before it on its
 * parent, after the given time (ISO); none when there is none.
 */
export function passOnNewestCommit(
  /** Newest first. */
  commits: readonly Commit[],
  events: readonly WrittenEvent[],
  asked: { readonly gate: Gate; readonly since: string }
): GatePass | undefined {
  const [newest] = commits
  return newest === undefined
    ? undefined
    : gatePassesOf([newest], events, asked.since).findLast((pass) => {
        return runsAtLeast(pass.gate, asked.gate)
      })
}

/**
 * The commits that the gate asked for, or one that runs more, passed on after the given time (ISO), each once. A task
 * may close on the pass of a later commit too, which is not among its own passes.
 */
export function headsOfPasses(
  events: readonly WrittenEvent[],
  asked: { readonly gate: Gate; readonly since: string }
): string[] {
  const heads = events.flatMap((event) => {
    const isAsked = event.type === 'gate-passed' && event.at > asked.since && runsAtLeast(event.gate, asked.gate)
    return isAsked ? [event.head] : []
  })
  return [...new Set(heads)]
}

// The pass ran on the commit, on a merge commit that has it as first parent
// (the gate again after `git merge origin/dev`), or, for a commit that is no
// merge, on its first parent before it was made: at the second, as git keeps a
// commit's time, so a commit made in the second its gate passed counts.
function isPassOf(pass: GatePass, commit: Commit): boolean {
  return (
    pass.head === commit.sha ||
    (commit.merges?.includes(pass.head) ?? false) ||
    (!commit.merge && pass.head === commit.parent && wholeSecondOf(pass.at) <= Date.parse(commit.at))
  )
}

function wholeSecondOf(at: string): number {
  return Math.floor(Date.parse(at) / SECOND_MS) * SECOND_MS
}

// A gate runs all that the gates listed before it run
function runsAtLeast(passed: Gate, asked: Gate): boolean {
  return GATES.indexOf(passed) >= GATES.indexOf(asked)
}
