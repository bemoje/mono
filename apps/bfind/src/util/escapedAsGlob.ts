// the characters that have a meaning in a glob
const SYNTAX = /[[(){}|"*?+,]/g

/** Writes a text as a glob that matches only that text. A character with a meaning in a glob becomes a set: `[*]`. */
export function escapedAsGlob(text: string): string {
  return text.replaceAll(SYNTAX, '[$&]')
}
