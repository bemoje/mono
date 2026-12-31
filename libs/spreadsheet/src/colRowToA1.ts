import { colToLetter } from './colToLetter'

/**
 * Converts a column and row index to A1 notation.
 * @throws If `CR` is not two integers, or one is below the first index.
 */
export function colRowToA1(
  /** Column and row. */
  CR: readonly number[],
  {
    zeroIndexed = false,
  }: {
    /** Whether column and row are counted from 0. */
    zeroIndexed?: boolean
  } = {}
): string {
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
  return colToLetter(col, { zeroIndexed }) + (row - firstIndex + 1)
}
