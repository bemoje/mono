import type { ReadonlyMatrix } from './types/ReadonlyMatrix'

/** Whether both have the same dimensions and the same values, by `===`: `NaN` is not equal to `NaN`. */
export function matDeepEquals(matrix: ReadonlyMatrix, other: ReadonlyMatrix): boolean {
  return (
    matrix.length === other.length &&
    matrix.every((values, row) => {
      return hasSameValues(values, other[row])
    })
  )
}

function hasSameValues(values: readonly number[], others: readonly number[]): boolean {
  return (
    values.length === others.length &&
    values.every((value, index) => {
      return value === others[index]
    })
  )
}
