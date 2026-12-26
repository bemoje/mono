import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { isIndex } from './internal/isIndex'

/** Whether the matrix has a value at the position. */
export function matHas(matrix: ReadonlyMatrix, row: number, col: number): boolean {
  return isIndex(row, matrix.length) && isIndex(col, matrix[0].length)
}
