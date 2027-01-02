// What a glob reads as other than itself
const SYNTAX = /[[(){}|"*?+,]/g

/** A text as a glob that is of it alone: each character of the syntax of one is a set of itself. */
export function escapedAsGlob(text: string): string {
  return text.replaceAll(SYNTAX, '[$&]')
}
