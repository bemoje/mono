import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/** Whether the predicate holds for every value. */
export function matEvery(
  matrix: ReadonlyMatrix,
  predicate: (value: number, row: number, col: number) => boolean
): boolean {
  return matrix.every((values, row) => {
    return values.every((value, col) => {
      return predicate(value, row, col)
    })
  })
}
