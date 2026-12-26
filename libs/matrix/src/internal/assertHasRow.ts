import type { ReadonlyMatrix } from '../types/ReadonlyMatrix'
import { isIndex } from './isIndex'

export function assertHasRow(matrix: ReadonlyMatrix, row: number): void {
  if (!isIndex(row, matrix.length)) {
    throw new RangeError(`There is no row ${row} in a matrix of ${matrix.length} rows.`)
  }
}
