import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matMapRow } from './matMapRow'

/**
 * A copy with `n` multiplied into every value of the row.
 * @throws {RangeError} If there is no such row.
 */
export function matMultiplyRowBy(matrix: ReadonlyMatrix, row: number, n: number): Matrix {
  return matMapRow(matrix, row, (value) => {
    return value * n
  })
}
