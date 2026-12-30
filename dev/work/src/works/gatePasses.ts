/**
 * Which gate passes are of a work or a task. A `gate-passed` names no work: it ran on a commit, its `head`. It is of a
 * work or task when it ran on one of its commits, on a merge commit of that commit (`Commit.merges`), or on that
 * commit's first parent before the commit was made (a gate runs on the working tree, before the commit). A merge commit
 * has none of its parent: the gate there did not see the merged tree. A pass on another branch, or on a later ordinary
 * commit, is of none of them. A task may close on one of a later commit all the same (`headsOfPasses`, in
 * ../status/gatherStatus.ts).
 */
import type { Commit } from './commits'
import { GATES } from '../events/writtenEvent'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import type { Gate } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'

export type GatePass = Extract<WrittenEvent, { readonly type: 'gate-passed' }>

const SECOND_MS = secondsToMs(1)

/**
 * The passes of a work or a task, as the module's head says, oldest first.
 *
 * @param since - ISO; only passes after it.
 */
export function gatePassesOf(commits: readonly Commit[], events: readonly WrittenEvent[], since = ''): GatePass[] {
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
 * The newest pass of a gate that runs `gate`, or more, that is of the newest of `commits`, as the module's head says,
 * after `since` (ISO); none when there is none.
 *
 * @param commits - Newest first.
 */
export function passOnNewestCommit(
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

/** The commits that a gate that runs `gate`, or more, passed on after `since` (ISO), each once. */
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

/**
 * Whether the pass ran on the commit, on a merge commit that has it as first parent (the gate again after `git merge
 * origin/dev`), or, for a commit that is no merge, on its first parent before it was made: at the second, as git keeps
 * a commit's time, so a commit made in the second its gate passed counts.
 */
function isPassOf(pass: GatePass, commit: Commit): boolean {
  return (
    pass.head === commit.sha ||
    (commit.merges?.includes(pass.head) ?? false) ||
    (!commit.merge && pass.head === commit.parent && wholeSecondOf(pass.at) <= Date.parse(commit.at))
  )
}

/** An ISO time cut to its whole second, in milliseconds since 1970. */
function wholeSecondOf(at: string): number {
  return Math.floor(Date.parse(at) / SECOND_MS) * SECOND_MS
}

/** Whether `passed` runs what `asked` runs: a gate runs what the gates before it in `GATES` run. */
function runsAtLeast(passed: Gate, asked: Gate): boolean {
  return GATES.indexOf(passed) >= GATES.indexOf(asked)
}
