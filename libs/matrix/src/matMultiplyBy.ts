import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './types/ReadonlyMatrix'
import { matMap } from './matMap'

/** A copy with every value multiplied by `n`. */
export function matMultiplyBy(matrix: ReadonlyMatrix, n: number): Matrix {
  return matMap(matrix, (value) => {
    return value * n
  })
}
