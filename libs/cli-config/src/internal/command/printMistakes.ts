import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'

/** Prints the line of each mistake, or says that the file has no mistake. */
export function printMistakes(mistakeLines: readonly string[], filepath: string, logger: ConsoleLike): void {
  if (!mistakeLines.length) {
    logger.log(`There is no mistake in ${filepath}`)
    return
  }
  logger.log(mistakeLines.join('\n'))
}
