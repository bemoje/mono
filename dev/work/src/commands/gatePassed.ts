/** `yarn work gate-passed <gate>`: what a gate's script runs once the gate passed, so that the stage of a work knows it. */
import type { RecordingContext } from './recordingContext'
import type { RunGit } from '../git/runGit'
import type { WrittenEvent } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { checkedEvent } from '../events/eventFields'
import { runGit } from '../git/runGit'
import { SHORT_SHA_LENGTH } from '../works/commits'

/** A `gate-passed` as written. */
export type GatePassedEvent = Extract<WrittenEvent, { type: 'gate-passed' }>

const GATE_PASSED_LINE = /^gate passed: \S+ on \S+$/

/** The line that says a gate passed, which the gate's log ends with: `gate passed: prepush on 3d851f4`. */
export function gatePassedLine(event: GatePassedEvent): string {
  return `gate passed: ${event.gate} on ${event.head.slice(0, SHORT_SHA_LENGTH)}`
}

/** Whether a line of a log is the one `gatePassedLine` makes. */
export function isGatePassedLine(line: string): boolean {
  return GATE_PASSED_LINE.test(line)
}

/**
 * Records `gate-passed` of `gate` with what git says where it ran: the sha of HEAD and the branch.
 *
 * @throws {Error} When git cannot say HEAD, or `gate` is no gate (`checkedEvent`).
 */
export function recordGatePassed(context: RecordingContext, gate: string, run: RunGit = runGit): GatePassedEvent {
  const cwd = process.cwd()
  const head = run(['rev-parse', 'HEAD'], cwd).trim()
  const branch = run(['branch', '--show-current'], cwd).trim()
  const event = { type: 'gate-passed', by: context.by, gate, head, ...(branch ? { branch } : {}) }
  // One event was given, so one is written, and it is the gate-passed that was made
  return appendEvents(context.mainCheckout, [checkedEvent(event)])[0]! as GatePassedEvent
}
