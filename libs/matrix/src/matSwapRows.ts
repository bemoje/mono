import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { assertHasRow } from './internal/assertHasRow'
import { matClone } from './matClone'

/**
 * A copy with the two rows swapped.
 * @throws {RangeError} If there is no such row.
 */
export function matSwapRows(matrix: ReadonlyMatrix, row1: number, row2: number): Matrix {
  assertHasRow(matrix, row1)
  assertHasRow(matrix, row2)
  const result = matClone(matrix)
  result[row1] = [...matrix[row2]]
  result[row2] = [...matrix[row1]]
  return result
}
