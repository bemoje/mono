/** The text with at most `max` empty lines in a row. A line of only whitespace is empty. */
export function limitEmptyLines(text: string, max: number): string {
  let emptyInARow = 0
  return text
    .split(/\r?\n/)
    .filter((line) => {
      emptyInARow = line.trim() ? 0 : emptyInARow + 1
      return emptyInARow === 0 || emptyInARow <= max
    })
    .join('\n')
}
