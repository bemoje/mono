import type { Option } from './types/Option'
import type { ParsedInput } from './types/ParsedInput'
import type { ParsedOption } from './types/ParsedOption'
import type { Token } from './internal/parsing/Token'
import { choiceError } from './internal/values/choiceError'
import { inputOf } from './internal/parsing/inputOf'
import { parseTokens } from './internal/parsing/parseTokens'

type ParseResult = ParsedInput & {
  /** What is wrong, in the order of argv: the flag that has the error, and a message. */
  errors: { rawName: string; message: string }[]
}

/**
 * Parse options and arguments without running a command, such as a command line that is saved or that is still being
 * typed.
 *
 * ```ts
 * const { options, args, errors } = parseOptions(['-v', 'in.txt'], getCommandOptions(cmd))
 * ```
 *
 * The result is a {@link ParsedInput} with a list of errors. The values are normalized, and checked against the
 * choices. An option with an error is left out, and the error is listed. A required option that is missing is no error
 * here.
 *
 * To parse several command lines as one, parse each on its own and then join the lists.
 */
export function parseOptions(
  argv: readonly string[],
  options: readonly Option[],
  settings: {
    /**
     * For text that is still being typed. An item is an option only when it is a whole flag (`-t`, `--no-color`) or a
     * flag with its value (`--text=x`). Every other item (`-tname`, `--nosuch`, `--`) is a value or an argument.
     *
     * A long flag that is typed in another case (`--lineNumbers`) is still an unknown option.
     */
    wholeFlags?: boolean
  } = {}
): ParseResult {
  const tokens = parseTokens(argv, options, settings).map(withCheckedChoices)
  return { ...inputOf(tokens), errors: tokens.flatMap(errorsOf) }
}

// a value that is not among the choices makes an error of the option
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
