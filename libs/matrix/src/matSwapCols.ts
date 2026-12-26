import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasCol } from './internal/assertHasCol'
import { matClone } from './matClone'

/**
 * A copy with the two columns swapped.
 * @throws {RangeError} If there is no such column.
 */
export function matSwapCols(matrix: ReadonlyMatrix, col1: number, col2: number): Matrix {
  assertHasCol(matrix, col1)
  assertHasCol(matrix, col2)
  const result = matClone(matrix)
  matrix.forEach((values, row) => {
    result[row][col1] = values[col2]
    result[row][col2] = values[col1]
  })
  return result
}
