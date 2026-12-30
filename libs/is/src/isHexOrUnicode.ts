import type * as example from '../examples/isHexOrUnicode.example'

/**
 * Whether a string is hexadecimal digits, alone or after `0x` or the `\u` of a unicode escape, whose backslash may be
 * doubled.
 *
 * @see {@link example}
 */
export function isHexOrUnicode(s: string): boolean {
  return /^(\\\\?u|0x)?[\da-f]+$/i.test(s)
}
