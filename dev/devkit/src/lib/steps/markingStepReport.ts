import type { StepMark } from './stepMarks'
import type { StepReport } from './StepReport'
import { limitMsOfStep } from './limitMsOfStep'
import { secondsSince } from './secondsSince'
import { stepMarkText } from './stepMarks'

/** Marks the start and end of each step in the output, for the gate that runs this to name them and to time them. */
export function markingStepReport(): StepReport {
  const write = (mark: StepMark) => {
    process.stdout.write(`${stepMarkText(mark)}\n`)
  }
  return {
    step: async (line, run) => {
      write({ step: line, state: 'started', limitMs: limitMsOfStep(line) })
      const started = performance.now()
      let isPassed = false
      try {
        await run()
        isPassed = !process.exitCode
      } finally {
        write({ step: line, state: isPassed ? 'passed' : 'failed', seconds: secondsSince(started) })
      }
    },
    passed: () => {},
  }
}
