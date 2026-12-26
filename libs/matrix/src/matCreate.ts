import type { Matrix } from './types/Matrix'
import { assertPositiveInteger } from './internal/assertPositiveInteger'

/**
 * A new matrix of zeros.
 * @throws {RangeError} If `rows` or `cols` is not a positive integer.
 */
export function matCreate(rows: number, cols: number): Matrix {
  assertPositiveInteger(rows, 'rows')
  assertPositiveInteger(cols, 'cols')
  return Array.from({ length: rows }, () => {
    return new Array<number>(cols).fill(0)
  })
}
