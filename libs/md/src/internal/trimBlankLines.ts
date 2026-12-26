/** The lines without the blank ones before the first and after the last line with text. */
export function trimBlankLines(lines: readonly string[]): string[] {
  const hasText = (line: string) => {
    return line.trim() !== ''
  }
  const first = lines.findIndex(hasText)
  return first < 0 ? [] : lines.slice(first, lines.findLastIndex(hasText) + 1)
}
