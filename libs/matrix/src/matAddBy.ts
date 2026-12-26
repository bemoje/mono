import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matMap } from './matMap'

/** A copy with `n` added to every value. */
export function matAddBy(matrix: ReadonlyMatrix, n: number): Matrix {
  return matMap(matrix, (value) => {
    return value + n
  })
}
