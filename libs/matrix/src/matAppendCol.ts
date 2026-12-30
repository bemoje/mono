import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './types/ReadonlyMatrix'
import { assertHasLength } from './internal/assertHasLength'

/**
 * A copy with a column added at the right.
 * @throws A RangeError if there is not one value for each row.
 */
export function matAppendCol(
  matrix: ReadonlyMatrix,
  /** A value for each row. Zeros when left out. */
  values?: readonly number[]
): Matrix {
  const appended = values ?? new Array<number>(matrix.length).fill(0)
  assertHasLength(appended, matrix.length, 'the appended column')
  return matrix.map((rowValues, row) => {
    return [...rowValues, appended[row]]
  })
}
