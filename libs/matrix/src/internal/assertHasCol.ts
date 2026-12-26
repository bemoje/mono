import type { ReadonlyMatrix } from '../types/ReadonlyMatrix'
import { isIndex } from './isIndex'

export function assertHasCol(matrix: ReadonlyMatrix, col: number): void {
  if (!isIndex(col, matrix[0].length)) {
    throw new RangeError(`There is no column ${col} in a matrix of ${matrix[0].length} columns.`)
  }
}
