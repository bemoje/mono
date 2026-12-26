import { describe } from 'vitest'
import { it } from 'vitest'
import { matAddColBy } from '../matAddColBy'

describe(matAddColBy.name, () => {
  it.todo('should add n to the values of the column only')
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
