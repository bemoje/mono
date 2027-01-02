import type { Option } from './types/Option'
import type { ParsedInput } from './types/ParsedInput'
import type { ParsedOption } from './types/ParsedOption'
import type { Token } from './internal/parsing/Token'
import { choiceError } from './internal/values/choiceError'
import { inputOf } from './internal/parsing/inputOf'
import { parseTokens } from './internal/parsing/parseTokens'

type ParseResult = ParsedInput & {
  /** what is wrong, in the order of the words, each with the option at fault as it was named */
  errors: { rawName: string; message: string }[]
}

/**
 * Reads words as the command line reads them: the options given, in their order and without those that are wrong, the
 * arguments, and what is wrong. A required option that is not given is no error. To read several lines in a row, read
 * each on its own and join the lists.
 */
export function parseOptions(
  argv: readonly string[],
  options: readonly Option[],
  settings: {
    /**
     * for text that is still being typed: an option is only a word of its own (`-t`, `--no-color`) or one with its
     * value (`--text=x`), and every other word (`-tname`, `--nosuch`, `--`) is a value or an argument, but for a long
     * name typed in another case (`--lineNumbers`), which is an unknown option
     */
    wholeFlags?: boolean
  } = {}
): ParseResult {
  const tokens = parseTokens(argv, options, settings).map(withCheckedChoices)
  return { ...inputOf(tokens), errors: tokens.flatMap(errorsOf) }
}

// an option is wrongly given too when its choices do not allow a value of it
function withCheckedChoices(token: Token): Token {
  if (!('parsed' in token)) {
    return token
  }
  const { option, rawName } = token.parsed
  const message = optionChoiceError(token.parsed)
  return message ? { index: token.index, error: { rawName, message, optionName: option.name } } : token
}

function optionChoiceError({ option, values }: ParsedOption): string | undefined {
  if (!values.length) {
    return undefined
  }
  const error = choiceError(option.variadic ? values : values[0], option.choices)
  return error ? `Invalid option value ${option.flags}: ${error}` : undefined
}

function errorsOf(token: Token): ParseResult['errors'] {
  const found = 'unknown' in token ? token.unknown : 'error' in token ? token.error : undefined
  return found ? [{ rawName: found.rawName, message: found.message }] : []
}
