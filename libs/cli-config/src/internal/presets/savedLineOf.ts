import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { joinWords } from '../../joinWords'
import { toArgv } from '@bemoje/cli/toArgv'

/** The line that a preset of the options and arguments is saved as: each option by its long flag. */
export function savedLineOf(input: ParsedInput): string {
  return joinWords(toArgv(input, { longNames: true }))
}
