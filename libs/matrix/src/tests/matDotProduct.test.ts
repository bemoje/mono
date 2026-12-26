import { describe } from 'vitest'
import { it } from 'vitest'
import { matDotProduct } from '../matDotProduct'

describe(matDotProduct.name, () => {
  it.todo('should return the matrix product')
  it.todo('should return rows of the first by cols of the second for matrices that are not square')
  it.todo('should throw a RangeError when the rows of the second are not as many as the cols of the first')
  it.todo('should not change either matrix, nor share a row with one')
})
