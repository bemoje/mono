import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matMapRow } from './matMapRow'

/**
 * A copy with `n` subtracted from every value of the row.
 * @throws {RangeError} If there is no such row.
 */
export function matSubtractRowBy(matrix: ReadonlyMatrix, row: number, n: number): Matrix {
  return matMapRow(matrix, row, (value) => {
    return value - n
  })
}
