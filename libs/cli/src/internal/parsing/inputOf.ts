import type { ParsedInput } from '../../types/ParsedInput'
import type { Token } from './Token'

/** Collects the options and the arguments out of tokens. An unknown option and an option with an error are left out. */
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
