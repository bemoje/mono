import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'

/** Prints the lines of the mistakes and sets the exit code to 1, or says that there is no mistake. */
export function printMistakes(mistakeLines: readonly string[], filepath: string, logger: ConsoleLike): void {
  if (!mistakeLines.length) {
    logger.log(`There is no mistake in ${filepath}`)
    return
  }
  logger.log(mistakeLines.join('\n'))
  process.exitCode = 1
}
