/**
 * One word of a line, as a global pattern. A word is in quotes, which end at the next quote of that kind with
 * whitespace or the end of the line after it. Any other word ends at whitespace.
 */
export const WORD = /(["'])([\s\S]*?)\1(?!\S)|\S+/g
