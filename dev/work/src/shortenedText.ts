const ELLIPSIS = '...'

/** `text` cut to at most `maxLength` characters, `...` at its end when it was cut. */
export function shortenedText(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - ELLIPSIS.length)}${ELLIPSIS}` : text
}
