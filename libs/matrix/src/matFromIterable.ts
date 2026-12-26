import type { Matrix } from './types/Matrix'
import { assertHasLength } from './internal/assertHasLength'
import { assertPositiveInteger } from './internal/assertPositiveInteger'

/**
 * A new matrix of the given rows, each read once.
 * @throws {RangeError} If there is no row or no column, or the rows differ in length.
 */
export function matFromIterable(rows: Iterable<Iterable<number>>): Matrix {
  const matrix = Array.from(rows, (values) => {
    return Array.from(values)
  })
  assertPositiveInteger(matrix.length, 'the number of rows')
  const cols = matrix[0].length
  assertPositiveInteger(cols, 'the number of columns')
  matrix.forEach((values, row) => {
    return assertHasLength(values, cols, `row ${row}`)
  })
  return matrix
}
