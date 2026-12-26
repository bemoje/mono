import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasCol } from './internal/assertHasCol'

/**
 * Calls the callback for each value of the column, until it returns `false`.
 * @throws {RangeError} If there is no such column.
 */
export function matForEachInCol(
  matrix: ReadonlyMatrix,
  col: number,
  callback: (value: number, row: number) => void | boolean
): void {
  assertHasCol(matrix, col)
  matrix.every((values, row) => {
    return callback(values[col], row) !== false
  })
}
