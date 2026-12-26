import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matMapCol } from './matMapCol'

/**
 * A copy with `n` added to every value of the column.
 * @throws {RangeError} If there is no such column.
 */
export function matAddColBy(matrix: ReadonlyMatrix, col: number, n: number): Matrix {
  return matMapCol(matrix, col, (value) => {
    return value + n
  })
}
