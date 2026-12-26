import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matEvery } from './matEvery'
import { matHasDimensions } from './matHasDimensions'

/** Whether both have the same dimensions and the same values. */
export function matDeepEquals(matrix: ReadonlyMatrix, other: ReadonlyMatrix): boolean {
  return (
    matHasDimensions(matrix, other.length, other[0].length) &&
    matEvery(matrix, (value, row, col) => {
      return value === other[row][col]
    })
  )
}
