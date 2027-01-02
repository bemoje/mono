import type { ConsoleLike } from '../../../types/ConsoleLike'

/**
 * Tells the user which lines have a line of the app in them and stay, because they hold more, or are part of something
 * longer.
 */
export function sayWhatIsLeft(logger: ConsoleLike, left: readonly number[]): void {
  if (left.length) {
    logger.log(`Left as it is, as it is more than the line, or part of more: line ${left.join(' and ')}.`)
  }
}
