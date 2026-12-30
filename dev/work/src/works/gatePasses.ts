/**
 * Which gate passes are of a commit. A `gate-passed` says the `tree` the gate passed on, and is of each commit that has
 * that tree, whatever its message, its branch or when it was made. One recorded before that has no tree:
 * ./treelessPasses.ts.
 */
import type { Commit } from './commits'
import { GATES } from '../events/writtenEvent'
import type { Gate } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import { SHORT_SHA_LENGTH } from './commits'
import { isTreelessPassOf } from './treelessPasses'

export type GatePass = Extract<WrittenEvent, { readonly type: 'gate-passed' }>

/**
 * The passes of any of `commits`, oldest first.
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

/** The newest pass, of any of `commits`, of a gate that runs `gate` or more, after `since` (ISO); none with no such. */
export function lastPassOf(
  commits: readonly Commit[],
  events: readonly WrittenEvent[],
  asked: { readonly gate: Gate; readonly since: string }
): GatePass | undefined {
  return gatePassesOf(commits, events, asked.since).findLast((pass) => {
    return runsAtLeast(pass.gate, asked.gate)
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

/** Whether `passed` runs what `asked` runs: a gate runs what the gates before it in `GATES` run. */
function runsAtLeast(passed: Gate, asked: Gate): boolean {
  return GATES.indexOf(passed) >= GATES.indexOf(asked)
}
