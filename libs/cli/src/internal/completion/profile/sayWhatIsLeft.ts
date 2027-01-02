import type { ConsoleLike } from '../../../types/ConsoleLike'

/**
 * Tells the user which lines have a line of the app in them and stay, because they hold more, or are part of something
 * longer.
 */
export function sayWhatIsLeft(logger: ConsoleLike, left: readonly number[]): void {
  if (left.length === 1) {
    logger.log(`Line ${left[0]} is not changed: it holds other text too, or continues another line.`)
  } else if (left.length) {
    logger.log(
      `Lines ${left.join(' and ')} are not changed: each holds other text too, or continues another line.`
    )
  }
}
