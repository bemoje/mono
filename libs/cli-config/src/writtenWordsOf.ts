import { WORD } from './internal/presets/WORD'
import type { splitWords } from './splitWords'

/**
 * Cut a line into words as `splitWords` does, but leave the quotes around each word. Use it for a line that is still
 * being typed: a quote that is not closed is no error.
 */
export function writtenWordsOf(line: string): string[] {
  return line.match(WORD) ?? []
}
