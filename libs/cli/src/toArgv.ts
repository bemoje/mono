import type { ParsedInput } from './types/ParsedInput'
import type { ParsedOption } from './types/ParsedOption'
import { isOptionLike } from './internal/parsing/isOptionLike'
import type { parseOptions } from './parseOptions'

/**
 * Write options and arguments as argv, which is the opposite of `parseOptions`. Use it to save a command line, or to
 * hand it to another program.
 *
 * ```ts
 * const input = parseOptions(['--ext', 'ts', 'md', '--', 'src'], declared)
 * toArgv(input) // ['src', '--ext', 'ts', 'md']
 * ```
 *
 * The options keep their order and their flags. The arguments come first, because an option that takes a list would
 * take them for its values. When an argument starts with a dash, they come last, after `--`. A value that starts with a
 * dash is written in one item with its long flag: `--text=-x`.
 */
export function toArgv(
  { options, args }: ParsedInput,
  settings: {
    /**
     * Whether each option is written with its long flag, also when its short flag was typed. Use it for argv that is
     * saved, and parsed at a later time.
     */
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
  // a digit as a short flag would be parsed as the value of the option before
  // it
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
