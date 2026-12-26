import { describe } from 'vitest'
import { it } from 'vitest'
import { matFromIterable } from '../matFromIterable'

describe(matFromIterable.name, () => {
  it.todo('should make a matrix of the rows of an array')
  it.todo('should copy, so a later change of the given arrays does not change the matrix')
  it.todo('should read the outer iterable and each row once, as with generators')
  it.todo('should throw a RangeError that names the row whose length differs, shorter or longer')
  it.todo('should make two rows of the same array given twice')
  it.todo('should throw a RangeError for no rows')
  it.todo('should throw a RangeError for rows with no columns')
})
