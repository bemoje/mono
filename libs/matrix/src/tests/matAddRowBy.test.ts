import { describe } from 'vitest'
import { it } from 'vitest'
import { matAddRowBy } from '../matAddRowBy'

describe(matAddRowBy.name, () => {
  it.todo('should add n to the values of the row only')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
