/** Gives the line end that a text ends with, or an empty text when it ends with none. */
export function lineEndOf(text: string): string {
  return /(?:\r\n|\r|\n)?$/.exec(text)![0]
}
