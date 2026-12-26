import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasCol } from './internal/assertHasCol'
import { assertHasRow } from './internal/assertHasRow'
import { matClone } from './matClone'

/**
 * A copy with the value at the position.
 * @throws {RangeError} If there is no such row or column.
 */
export function matSet(matrix: ReadonlyMatrix, row: number, col: number, value: number): Matrix {
  assertHasRow(matrix, row)
  assertHasCol(matrix, col)
  const result = matClone(matrix)
  result[row][col] = value
  return result
}
