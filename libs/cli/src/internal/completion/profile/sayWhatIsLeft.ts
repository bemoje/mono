import type { ConsoleLike } from '../../../types/ConsoleLike'

/** Says which lines hold one of the app and stay, as they are more than that, or part of more. */
export function sayWhatIsLeft(logger: ConsoleLike, left: readonly number[]): void {
  if (left.length) {
    logger.log(`Left as it is, as it is more than the line, or part of more: line ${left.join(' and ')}.`)
  }
}
