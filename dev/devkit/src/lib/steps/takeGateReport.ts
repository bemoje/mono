import type { StepReport } from './StepReport'
import { STEP_MARKS_VARIABLE } from './stepMarks'
import { markingStepReport } from './markingStepReport'

/**
 * The report that marks the steps for the gate that runs this; none outside a gate. The variable that asks for it is
 * taken out of the environment, so that what a step runs, tests among them, does not mark its own steps.
 */
export function takeGateReport(): StepReport | undefined {
  const isOfGate = process.env[STEP_MARKS_VARIABLE] !== undefined
  Reflect.deleteProperty(process.env, STEP_MARKS_VARIABLE)
  return isOfGate ? markingStepReport() : undefined
}
