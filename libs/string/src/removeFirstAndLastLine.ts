/** The text without its first and last line. */
export function removeFirstAndLastLine(text: string): string {
  return text.split(/\r?\n/).slice(1, -1).join('\n')
}
