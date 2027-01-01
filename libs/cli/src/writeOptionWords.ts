import type { GivenOption } from './types/GivenOption'
import { isOptionLike } from './lib/internal/isOptionLike'

/**
 * Writes options as the words that give them, the inverse of reading them: the order and the names are kept, also a
 * flag that is turned off. A value that starts with a dash is written in one word with its long name, and an implicit
 * value is not written.
 */
export function writeOptionWords(
  given: readonly GivenOption[],
  settings: {
    /** each option is named by its long flag, however it was named: for words that are read later */
    longNames?: boolean
  } = {}
): string[] {
  return given.flatMap((entry) => {
    return wordsOf(entry, settings)
  })
}

function wordsOf(
  { option, rawName, isNegated, values }: GivenOption,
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
