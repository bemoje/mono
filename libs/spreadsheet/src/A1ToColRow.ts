import { letterToCol } from './letterToCol'
import { rexec } from '@bemoje/regex/rexec'

/**
 * Converts an A1 notation string to a column-row pair.
 * @param zeroIndexed Whether column and row are counted from 0.
 * @throws If the A1 string is invalid.
 * @example ```ts
 * A1ToColRow('B2')
 * //=> [2, 2]
 * A1ToColRow('B2', true)
 * //=> [1, 1]
 * ```
 */
export function A1ToColRow(A1: string, zeroIndexed = false): number[] {
  const REGEX_VALID_A1 = /^(?<a>[A-Z]+)(?<n>[1-9][0-9]*)$/gi
  const matches = [...rexec(REGEX_VALID_A1, A1)]
  if (!matches.length) {
    throw new TypeError(`Invalid A1 string: ${A1}`)
  }
  const adjust = zeroIndexed ? 1 : 0
  return [letterToCol(matches[0].groups.a) - adjust, parseInt(matches[0].groups.n) - adjust]
}
