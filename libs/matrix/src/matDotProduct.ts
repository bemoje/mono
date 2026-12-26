import type { Matrix } from './types/Matrix'
import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/**
 * The matrix product `matrix · other`.
 * @throws {RangeError} If `other` does not have as many rows as `matrix` has columns.
 */
export function matDotProduct(matrix: ReadonlyMatrix, other: ReadonlyMatrix): Matrix {
  const cols = matrix[0].length
  if (other.length !== cols) {
    throw new RangeError(`Expected the other matrix to have ${cols} rows, got ${other.length}.`)
  }
  const otherCols = other[0].map((_value, col) => {
    return other.map((values) => {
      return values[col]
    })
  })
  return matrix.map((values) => {
    return otherCols.map((otherCol) => {
      return sumOfProducts(values, otherCol)
    })
  })
}

function sumOfProducts(values: readonly number[], others: readonly number[]): number {
  return values.reduce((sum, value, index) => {
    return sum + value * others[index]
  }, 0)
}
