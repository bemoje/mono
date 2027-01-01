import type { GivenOption } from './types/GivenOption'
import { isOptionLike } from './lib/internal/isOptionLike'

/**
 * Writes options as the words that give them, the inverse of reading them: the order, the names and what is undone are
 * kept. A value that starts with a dash is written in one word with its long name, and an implicit value is not written.
 */
export function writeOptionWords(given: readonly GivenOption[]): string[] {
  return given.flatMap(wordsOf)
}

function wordsOf({ option, rawName, isNegated, values }: GivenOption): string[] {
  const long = `--${isNegated ? 'no-' : ''}${option.long}`
  // a digit as a short flag would be read as the value of the option before it
  const name = isOptionLike(rawName) ? rawName : long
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
