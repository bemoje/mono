/** Each line of the text trimmed. */
export function trimLines(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      return line.trim()
    })
    .join('\n')
}
