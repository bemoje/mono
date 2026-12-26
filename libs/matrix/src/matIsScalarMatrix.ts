import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matEvery } from './matEvery'
import { matIsSquareMatrix } from './matIsSquareMatrix'

/** Whether the matrix is square, with one value all along its diagonal and zeros elsewhere. */
export function matIsScalarMatrix(matrix: ReadonlyMatrix): boolean {
  const scalar = matrix[0][0]
  return (
    matIsSquareMatrix(matrix) &&
    matEvery(matrix, (value, row, col) => {
      return value === (row === col ? scalar : 0)
    })
  )
}
