import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/** Calls the callback for each value of the diagonal from the top left, until it returns `false`. */
export function matForEachInDiagonal(
  matrix: ReadonlyMatrix,
  callback: (value: number, row: number, col: number) => void | boolean
): void {
  const diagonalRows = matrix.slice(0, matrix[0].length)
  diagonalRows.every((values, index) => {
    return callback(values[index], index, index) !== false
  })
}
