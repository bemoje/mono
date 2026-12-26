import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matHasDimensions } from './matHasDimensions'

/** Whether there are as many rows as columns. */
export function matIsSquareMatrix(matrix: ReadonlyMatrix): boolean {
  return matHasDimensions(matrix, matrix.length, matrix.length)
}
