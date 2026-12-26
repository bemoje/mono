import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasRow } from './internal/assertHasRow'
import { matMap } from './matMap'

/**
 * A copy with the values of the row replaced by what the callback returns.
 * @throws {RangeError} If there is no such row.
 */
export function matMapRow(
  matrix: ReadonlyMatrix,
  row: number,
  callback: (value: number, col: number) => number
): Matrix {
  assertHasRow(matrix, row)
  return matMap(matrix, (value, currentRow, col) => {
    return currentRow === row ? callback(value, col) : value
  })
}
