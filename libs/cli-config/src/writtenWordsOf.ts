import { WORD } from './internal/presets/WORD'

/** The words of a line as they are written in it: one in quotes has them. */
export function writtenWordsOf(line: string): string[] {
  return line.match(WORD) ?? []
}
