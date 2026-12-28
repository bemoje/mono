/** The text without the whitespace at the start of each line. */
export function trimLinesStart(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      return line.trimStart()
    })
    .join('\n')
}
