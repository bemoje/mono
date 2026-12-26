import type { Matrix } from './types/Matrix'
import { assertPositiveInteger } from './internal/assertPositiveInteger'
import { matCreate } from './matCreate'
import { matMap } from './matMap'

/**
 * A new square matrix with ones on the diagonal and zeros elsewhere.
 * @throws {RangeError} If `size` is not a positive integer.
 */
export function matIdentity(size: number): Matrix {
  assertPositiveInteger(size, 'size')
  return matMap(matCreate(size, size), (_value, row, col) => {
    return row === col ? 1 : 0
  })
}
