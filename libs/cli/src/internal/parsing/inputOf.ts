import type { ParsedInput } from '../../types/ParsedInput'
import type { Token } from './Token'

/** Gives the options and the arguments of a command line whose words were read. What is wrong in it is in neither. */
export function inputOf(tokens: readonly Token[]): ParsedInput {
  return {
    options: tokens.flatMap((token) => {
      return 'parsed' in token ? [token.parsed] : []
    }),
    args: tokens.flatMap((token) => {
      return 'argument' in token ? [token.argument] : []
    }),
  }
}
