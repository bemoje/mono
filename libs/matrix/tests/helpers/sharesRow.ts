import type { ReadonlyMatrix } from '../../src/types/ReadonlyMatrix'

/** Whether a row of the one is the same array as a row of the other. */
export function sharesRow(matrix: ReadonlyMatrix, other: ReadonlyMatrix): boolean {
  return matrix.some((values) => {
    return other.includes(values)
  })
}
