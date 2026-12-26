import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/** A new matrix of what the callback returns for each value. */
export function matMap(
  matrix: ReadonlyMatrix,
  callback: (value: number, row: number, col: number) => number
): Matrix {
  return matrix.map((values, row) => {
    return values.map((value, col) => {
      return callback(value, row, col)
    })
  })
}
