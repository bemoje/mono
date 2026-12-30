/** `yarn work gate-passed <gate>`: what a gate's script runs once the gate passed, so that the stage of a work knows it. */
import type { RecordingContext } from './recordingContext'
import type { GatePass } from '../works/gatePasses'
import type { RunGit } from '../git/runGit'
import { appendEvents } from '../database/eventsTable'
import { checkedEvent } from '../events/eventFields'
import { runGit } from '../git/runGit'
import { gatedNameOf } from '../works/gatePasses'
import { writeWorkingTree } from '../git/workingTree'

const GATE_PASSED_LINE = /^gate passed: \S+ on (?:tree )?\S+$/

/** The line that says a gate passed, which the gate's log ends with: `gate passed: prepush on tree 3d851f4`. */
export function gatePassedLine(event: GatePass): string {
  return `gate passed: ${event.gate} on ${gatedNameOf(event)}`
}

/** Whether a line of a log is the one `gatePassedLine` makes, or made before a pass had a tree. */
export function isGatePassedLine(line: string): boolean {
  return GATE_PASSED_LINE.test(line)
}

/**
 * Records `gate-passed` of `gate` with what git says where it ran: the tree there is now, the sha of HEAD and the branch.
 *
 * @throws {Error} When git cannot say the tree or HEAD, or `gate` is no gate (`checkedEvent`).
 */
export function recordGatePassed(context: RecordingContext, gate: string, run: RunGit = runGit): GatePass {
  const cwd = process.cwd()
  const head = run(['rev-parse', 'HEAD'], cwd).trim()
  const branch = run(['branch', '--show-current'], cwd).trim()
  const tree = writeWorkingTree(cwd, run)
  const event = { type: 'gate-passed', by: context.by, gate, head, tree, ...(branch ? { branch } : {}) }
  // One event was given, so one is written, and it is the gate-passed that was made
  return appendEvents(context.mainCheckout, [checkedEvent(event)])[0]! as GatePass
}
