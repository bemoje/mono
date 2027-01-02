/** The last line end of a text, where it ends with one. */
export function lineEndOf(text: string): string {
  return /(?:\r\n|\r|\n)?$/.exec(text)![0]
}
