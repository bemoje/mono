import type { GivenOption } from '@bemoje/cli/GivenOption'
import { joinWords } from '../../joinWords'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/** The line that a preset of the options is saved as: each option by its long flag. */
export function savedLineOf(given: readonly GivenOption[]): string {
  return joinWords(writeOptionWords(given, { longNames: true }))
}
