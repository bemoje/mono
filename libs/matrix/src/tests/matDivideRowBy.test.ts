import { describe } from 'vitest'
import { it } from 'vitest'
import { matDivideRowBy } from '../matDivideRowBy'

describe(matDivideRowBy.name, () => {
  it.todo('should divide only the values of the row by n')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
