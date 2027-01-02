import type { ParsedInput } from './types/ParsedInput'
import type { ParsedOption } from './types/ParsedOption'
import { isOptionLike } from './internal/parsing/isOptionLike'

/**
 * Writes options and arguments as the words that give them, the inverse of reading them: the order and the names are
 * kept, also of what is turned off. A value that starts with a dash is written in one word with its long name, and an
 * implicit value is not written. Arguments come before the options, which would else take them for values, or after
 * them and `--` when one starts with a dash.
 */
export function toArgv(
  { options, args }: ParsedInput,
  settings: {
    /** each option is named by its long flag, however it was named: for words that are read later */
    longNames?: boolean
  } = {}
): string[] {
  const optionItems = options.flatMap((entry) => {
    return itemsOf(entry, settings)
  })
  const isParsedAsOption = args.some((arg) => {
    return arg.startsWith('-')
  })
  return isParsedAsOption ? [...optionItems, '--', ...args] : [...args, ...optionItems]
}

function itemsOf(
  { option, rawName, isNegated, values }: ParsedOption,
  { longNames }: { longNames?: boolean }
): string[] {
  const long = `--${isNegated ? 'no-' : ''}${option.long}`
  // a digit as a short flag would be read as the value of the option before it
  const name = !longNames && isOptionLike(rawName) ? rawName : long
  if (!values.length) {
    return [name]
  }
  return values.flatMap((value, i) => {
    if (value.startsWith('-')) {
      return [`${long}=${value}`]
    }
    return i === 0 ? [name, value] : [value]
  })
}
