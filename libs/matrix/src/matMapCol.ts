import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasCol } from './internal/assertHasCol'
import { matMap } from './matMap'

/**
 * A copy with the values of the column replaced by what the callback returns.
 * @throws {RangeError} If there is no such column.
 */
export function matMapCol(
  matrix: ReadonlyMatrix,
  col: number,
  callback: (value: number, row: number) => number
): Matrix {
  assertHasCol(matrix, col)
  return matMap(matrix, (value, row, currentCol) => {
    return currentCol === col ? callback(value, row) : value
  })
}
