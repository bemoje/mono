import type { RunContext } from '@bemoje/cli/RunContext'
import colors from 'ansi-colors'

/** Prints the summary at the end of a run over several workspaces, after an empty line: what failed or did not start in red. */
export function printRunSummary(logger: RunContext['logger'], lines: readonly string[]): void {
  logger.log('')
  for (const line of lines) {
    logger.log(line.startsWith('failed') || line.startsWith('not started') ? colors.red(line) : line)
  }
}
