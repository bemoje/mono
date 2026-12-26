import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasRow } from './internal/assertHasRow'

/**
 * Calls the callback for each value of the row, until it returns `false`.
 * @throws {RangeError} If there is no such row.
 */
export function matForEachInRow(
  matrix: ReadonlyMatrix,
  row: number,
  callback: (value: number, col: number) => void | boolean
): void {
  assertHasRow(matrix, row)
  matrix[row].every((value, col) => {
    return callback(value, col) !== false
  })
}
