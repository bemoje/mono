/** The text without its empty lines. A line of only whitespace is empty. */
export function removeEmptyLines(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => {
      return !!line.trim()
    })
    .join('\n')
}
