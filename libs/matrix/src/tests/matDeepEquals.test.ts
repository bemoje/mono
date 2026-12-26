import { describe } from 'vitest'
import { it } from 'vitest'
import { matDeepEquals } from '../matDeepEquals'

describe(matDeepEquals.name, () => {
  it.todo('should be true for the same dimensions and values')
  it.todo('should be false for one value that differs')
  it.todo('should be false for a larger matrix that starts with the same values, in rows or in cols')
  it.todo('should be false for a smaller matrix')
  it.todo('should be false when a later row is longer or shorter, in the first or in the second')
  it.todo('should be true for 0 and -0, and false for NaN and NaN')
  it.todo('should be false for an array with no rows and a matrix, either way round')
  it.todo('should not change either matrix')
})
