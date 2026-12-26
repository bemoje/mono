import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './types/ReadonlyMatrix'
import { matMapCol } from './matMapCol'

/**
 * A copy with every value of the column multiplied by `n`.
 * @throws {RangeError} If there is no such column.
 */
export function matMultiplyColBy(matrix: ReadonlyMatrix, col: number, n: number): Matrix {
  return matMapCol(matrix, col, (value) => {
    return value * n
  })
}
