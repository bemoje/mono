import type { RunContext } from '@bemoje/cli/RunContext'
import type { StepReport } from './StepReport'
import colors from 'ansi-colors'
import { secondsSince } from './secondsSince'
import { withStartLine } from './withStartLine'

/** Names each step for a reader: an `[OK]` line when done, `[STARTED]` while it runs on a terminal, `[PASS]` at the end. */
export function terminalStepReport(logger: RunContext['logger']): StepReport {
  const took = (started: number) => {
    return [colors.gray(secondsSince(started).toFixed(1)), colors.gray('s')]
  }
  return {
    step: async (line, run) => {
      const started = performance.now()
      await withStartLine(line, run)
      if (!process.exitCode) {
        logger.log(line, colors.dim.green('[OK]'), ...took(started))
      }
    },
    passed: (started) => {
      logger.log(colors.green('[PASS]'), ...took(started))
    },
  }
}
