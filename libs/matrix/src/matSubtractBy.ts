import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matMap } from './matMap'

/** A copy with `n` subtracted from every value. */
export function matSubtractBy(matrix: ReadonlyMatrix, n: number): Matrix {
  return matMap(matrix, (value) => {
    return value - n
  })
}
