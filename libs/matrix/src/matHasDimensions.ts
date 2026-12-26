import type { ReadonlyMatrix } from './types/ReadonlyMatrix'

/** Whether the matrix has exactly this many rows and columns. */
export function matHasDimensions(matrix: ReadonlyMatrix, rows: number, cols: number): boolean {
  return matrix.length === rows && matrix[0].length === cols
}
