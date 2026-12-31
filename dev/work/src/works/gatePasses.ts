import type { Commit } from './commits'
import { GATES } from '../events/writtenEvent'
import type { Gate } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import { SHORT_SHA_LENGTH } from './commits'
import { isTreelessPassOf } from './treelessPasses'

export type GatePass = Extract<WrittenEvent, { readonly type: 'gate-passed' }>

/**
 * The passes of any of the given commits, oldest first. A pass says the tree the gate passed on, and is of each commit
 * that has that tree, whatever its message, its branch or when it was made.
 */
export function gatePassesOf(
  commits: readonly Commit[],
  events: readonly WrittenEvent[],
  /** ISO; only passes after it. */
  since: string = ''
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

/** The newest pass of the gate asked for, or of one that runs more, of any of the commits; none with no such. */
export function lastPassOf(
  commits: readonly Commit[],
  events: readonly WrittenEvent[],
  asked: { readonly gate: Gate; readonly since: string }
): GatePass | undefined {
  return gatePassesOf(commits, events, asked.since).findLast((pass) => {
    return runsAtLeast(pass.gate, asked.gate)
  })
}

/** The newest pass on a tree of the gate asked for, or of one that runs more; none with no such. */
export function passOfTree(events: readonly WrittenEvent[], tree: string, asked: Gate): GatePass | undefined {
  return events.findLast((event): event is GatePass => {
    return event.type === 'gate-passed' && event.tree === tree && runsAtLeast(event.gate, asked)
  })
}

/** What a pass was on, as a person reads it: `tree 3d851f4`, or the commit it ran on for one with no tree. */
export function gatedNameOf(pass: Pick<GatePass, 'tree' | 'head'>): string {
  return pass.tree === undefined
    ? pass.head.slice(0, SHORT_SHA_LENGTH)
    : `tree ${pass.tree.slice(0, SHORT_SHA_LENGTH)}`
}

function isPassOf(pass: GatePass, commit: Commit): boolean {
  return pass.tree === undefined ? isTreelessPassOf(pass, commit) : pass.tree === commit.tree
}

// A gate runs all that the gates listed before it run
function runsAtLeast(passed: Gate, asked: Gate): boolean {
  return GATES.indexOf(passed) >= GATES.indexOf(asked)
}
