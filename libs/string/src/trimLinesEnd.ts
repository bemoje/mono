/** The text without the whitespace at the end of each line. */
export function trimLinesEnd(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      return line.trimEnd()
    })
    .join('\n')
}
