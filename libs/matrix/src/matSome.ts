import type { ReadonlyMatrix } from './types/ReadonlyMatrix'

/** Whether the predicate holds for any value. */
export function matSome(
  matrix: ReadonlyMatrix,
  predicate: (value: number, row: number, col: number) => boolean
): boolean {
  return matrix.some((values, row) => {
    return values.some((value, col) => {
      return predicate(value, row, col)
    })
  })
}
