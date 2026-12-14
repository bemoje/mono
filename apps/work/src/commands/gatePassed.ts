/** `yarn work gate-passed <gate>`: what a gate's script runs once the gate passed, so that the stage of a piece knows it. */
import type { RecordingContext } from './recordingContext'
import type { RunGit } from '../git/runGit'
import type { WorkEvent } from '../events/workEvent'
import { appendEvents } from '../database/eventsTable'
import { checkedEvent } from '../events/eventFields'
import { runGit } from '../git/runGit'

/**
 * Records `gate-passed` of `gate` with what git says where it ran: the sha of HEAD and the branch.
 *
 * @throws {Error} When git cannot say HEAD, or `gate` is no gate (`checkedEvent`).
 */
export function recordGatePassed(context: RecordingContext, gate: string, run: RunGit = runGit): WorkEvent {
  const cwd = process.cwd()
  const head = run(['rev-parse', 'HEAD'], cwd).trim()
  const branch = run(['branch', '--show-current'], cwd).trim()
  const event = { type: 'gate-passed', by: context.by, gate, head, ...(branch ? { branch } : {}) }
  // One event was given, so one is written
  return appendEvents(context.mainCheckout, [checkedEvent(event)])[0]!
}
