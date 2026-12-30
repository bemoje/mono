/**
 * Which commit a `gate-passed` is of that was recorded before a pass said its tree: only its `head` tells, the commit
 * it ran on, and the commit made of what the gate saw came after that.
 */
import type { Commit } from './commits'
import type { GatePass } from './gatePasses'
import type { WrittenEvent } from '../events/writtenEvent'
import { secondsToMs } from '@bemoje/date/secondsToMs'

const SECOND_MS = secondsToMs(1)

/**
 * Whether a pass with no tree ran on the commit, on a merge commit that has it as first parent, or, for a commit that
 * is no merge, on its first parent before it was made: at the second, as git keeps a commit's time.
 */
export function isTreelessPassOf(pass: GatePass, commit: Commit): boolean {
  return (
    pass.head === commit.sha ||
    (commit.merges?.includes(pass.head) ?? false) ||
    (!commit.merge && pass.head === commit.parents[0] && wholeSecondOf(pass.at) <= Date.parse(commit.at))
  )
}

/** The events but for the gate passes that say their tree. */
export function withoutTreePasses(events: readonly WrittenEvent[]): WrittenEvent[] {
  return events.filter((event) => {
    return event.type !== 'gate-passed' || event.tree === undefined
  })
}

/** An ISO time cut to its whole second, in milliseconds since 1970. */
function wholeSecondOf(at: string): number {
  return Math.floor(Date.parse(at) / SECOND_MS) * SECOND_MS
}
