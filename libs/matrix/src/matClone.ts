import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/** A copy that shares no array with the matrix. */
export function matClone(matrix: ReadonlyMatrix): Matrix {
  return matrix.map((values) => {
    return [...values]
  })
}
