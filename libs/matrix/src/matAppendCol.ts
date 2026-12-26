import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasLength } from './internal/assertHasLength'

/**
 * A copy with a column added at the right.
 * @param values A value for each row. Zeros when left out.
 * @throws {RangeError} If there is not one value for each row.
 */
export function matAppendCol(matrix: ReadonlyMatrix, values?: readonly number[]): Matrix {
  const appended = values ?? new Array<number>(matrix.length).fill(0)
  assertHasLength(appended, matrix.length, 'the appended column')
  return matrix.map((rowValues, row) => {
    return [...rowValues, appended[row]]
  })
}
