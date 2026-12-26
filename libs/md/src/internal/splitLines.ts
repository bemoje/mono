/** The lines of a text, whichever line endings it has. */
export function splitLines(text: string): string[] {
  return text.split(/\r\n?|\n/)
}
