import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './types/ReadonlyMatrix'
import { assertHasLength } from './internal/assertHasLength'
import { matClone } from './matClone'

/**
 * A copy with a row added at the bottom.
 * @throws A RangeError if there is not one value for each column.
 */
export function matAppendRow(
  matrix: ReadonlyMatrix,
  /** A value for each column. Zeros when left out. */
  values?: readonly number[]
): Matrix {
  const cols = matrix[0].length
  const appended = values ?? new Array<number>(cols).fill(0)
  assertHasLength(appended, cols, 'the appended row')
  return matClone([...matrix, appended])
}
