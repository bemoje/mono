import type { RecordingContext } from './recordingContext'
import type { GatePass } from '../works/gatePasses'
import type { RunGit } from '../git/runGit'
import { appendEvents } from '../database/eventsTable'
import { checkedEvent } from '../events/eventFields'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'
import { gatedNameOf } from '../works/gatePasses'
import { writeWorkingTree } from '../git/workingTree'

/** A gate whose checks passed, and the tree there was before them; empty when git could not say it. */
export type CheckedGate = { readonly gate: string; readonly checkedTree: string }

/** The tree at the end of a gate is not the one its checks began on: they were not of what is there. */
export class TreeChangedError extends Error {}

const GATE_PASSED_LINE = /^gate passed: \S+ on (?:tree )?\S+$/

/** The line that says a gate passed, which the gate's log ends with: `gate passed: prepush on tree 3d851f4`. */
export function gatePassedLine(event: GatePass): string {
  return `gate passed: ${event.gate} on ${gatedNameOf(event)}`
}

/** Whether a line of a log is the one that says a gate passed, also as it was before a pass had a tree. */
export function isGatePassedLine(line: string): boolean {
  return GATE_PASSED_LINE.test(line)
}

/**
 * Records the pass and prints its line, and gives the exit code to end with. A tree that changed while the checks ran
 * fails the gate; a pass that cannot be recorded for any other reason only says so. A gate's script ends with it once
 * its checks passed, so that the stage of a work knows it.
 */
export function finishGate(checked: CheckedGate, contextOf: () => RecordingContext, run: RunGit = runGit): 0 | 1 {
  try {
    console.log(gatePassedLine(recordGatePassed(contextOf(), checked, run)))
  } catch (error) {
    if (error instanceof TreeChangedError) {
      console.error(error.message)
      return 1
    }
    // The gate passed: a pass that cannot be recorded does not fail it
    console.error(`The pass of ${checked.gate} is not recorded: ${toError(error).message}`)
  }
  return 0
}

/**
 * Records that the gate passed with what git says where it ran: the tree there is now, the sha of HEAD and the branch.
 *
 * @throws When the tree is not the checked one, naming the files that differ.
 * @throws When git cannot say the tree or HEAD, now or before the checks, or the gate is none.
 */
export function recordGatePassed(context: RecordingContext, checked: CheckedGate, run: RunGit = runGit): GatePass {
  const { gate, checkedTree } = checked
  if (!checkedTree) {
    throw new Error('the tree before the checks is not known')
  }
  const cwd = process.cwd()
  const head = run(['rev-parse', 'HEAD'], cwd).trim()
  const branch = run(['branch', '--show-current'], cwd).trim()
  const tree = writeWorkingTree(cwd, run)
  if (tree !== checkedTree) {
    const changed = run(['diff', '--name-status', '--no-renames', checkedTree, tree], cwd)
    throw new TreeChangedError(
      `The tree changed while ${gate} checked it, so no pass is recorded. Run the gate again. Changed:\n${changed.trimEnd()}`
    )
  }
  const event = { type: 'gate-passed', by: context.by, gate, head, tree, ...(branch ? { branch } : {}) }
  // One event was given, so one is written: the pass made above
  return appendEvents(context.mainCheckout, [checkedEvent(event)])[0]! as GatePass
}
