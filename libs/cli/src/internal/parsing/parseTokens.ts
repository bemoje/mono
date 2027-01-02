import type { ParsedOption } from '../../types/ParsedOption'
import type { Option } from '../../types/Option'
import type { Token } from './Token'
import { numberError } from '../values/numberError'
import { tokenize } from './tokenize'
import { toError } from '@bemoje/fn/toError'

type OptionToken = Extract<Token, { parsed: ParsedOption }>

/** Reads the words as the options of a command. Each value is the one that the option keeps. */
export function parseTokens(
  argv: readonly string[],
  options: readonly Option[],
  settings?: { wholeFlags?: boolean }
): Token[] {
  // last, when each list has all its words
  return tokenize(argv, options, settings).map(withNormalizedValues)
}

// an option is wrongly given when a value of it is no number where it has to
// be, or cannot be normalized
function withNormalizedValues(token: Token): Token {
  if (!('parsed' in token)) {
    return token
  }
  return token.parsed.option.type === 'number' ? checkedAsNumbers(token) : normalized(token)
}

// the words are kept as they are written
function checkedAsNumbers(token: OptionToken): Token {
  const { option, values } = token.parsed
  const [message] = values.flatMap((value) => {
    return numberError(value) ?? []
  })
  return message ? withError(token, `Invalid option value ${option.flags}: ${message}`) : token
}

function normalized(token: OptionToken): Token {
  const { option, values } = token.parsed
  if (!option.normalizeValue) {
    return token
  }
  const normalizedValues: string[] = []
  for (const value of values) {
    try {
      normalizedValues.push(option.normalizeValue(value))
    } catch (error) {
      return withError(token, `Invalid option value ${option.flags}: Got \`${value}\`. ${toError(error).message}`)
    }
  }
  return { index: token.index, parsed: { ...token.parsed, values: normalizedValues } }
}

function withError({ index, parsed: { option, rawName } }: OptionToken, message: string): Token {
  return { index, error: { rawName, message, optionName: option.name } }
}
