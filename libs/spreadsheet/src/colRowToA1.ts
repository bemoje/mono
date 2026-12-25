import { colToLetter } from './colToLetter'

/**
 * Converts a column and row index to A1 notation.
 * @param CR Column and row.
 * @param zeroIndexed Whether column and row are counted from 0.
 * @throws If `CR` is not two integers, or one is below the first index.
 * @example ```ts
 * colRowToA1([3, 5])
 * //=> 'C5'
 * colRowToA1([3, 5], true)
 * //=> 'D6'
 * ```
 */
export function colRowToA1(CR: readonly number[], zeroIndexed = false): string {
  if (CR.length !== 2) {
    throw new TypeError(`Expected CR to be length 2. Got: ${CR.length}`)
  }
  const [col, row] = CR
  const firstIndex = zeroIndexed ? 0 : 1
  if (!Number.isInteger(row)) {
    throw new TypeError(`Expected row to be an integer. Got: ${row}`)
  }
  if (row < firstIndex) {
    throw new TypeError(`Expected row to be at least ${firstIndex}. Got: ${row}`)
  }
  return colToLetter(col, zeroIndexed) + (row - firstIndex + 1)
}
