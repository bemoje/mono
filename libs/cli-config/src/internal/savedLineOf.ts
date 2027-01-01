import type { GivenOption } from '@bemoje/cli/GivenOption'
import { joinWords } from '../joinWords'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/** The line that a preset of the options is saved as. */
export function savedLineOf(given: readonly GivenOption[]): string {
  return joinWords(writeOptionWords(given))
}
