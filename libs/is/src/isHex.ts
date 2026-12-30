/**
 * Whether a string is a hexadecimal number, with or without a prefix: `#` of colors, `0x`, `0h` or `'u'`, the last
 * also with a backslash before it, as in a regular expression.
 */
export function isHex(s: string): boolean {
  return /^(0x|0h|(\\?u)|#)?[\da-f]+$/i.test(s)
}
