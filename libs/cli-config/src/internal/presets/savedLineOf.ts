import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { joinWords } from '../../joinWords'
import { toArgv } from '@bemoje/cli/toArgv'

/**
 * Writes options and arguments as the line of a preset. Each option is written with its long flag, also when its short
 * flag was typed.
 */
export function savedLineOf(input: ParsedInput): string {
  return joinWords(toArgv(input, { longNames: true }))
}
