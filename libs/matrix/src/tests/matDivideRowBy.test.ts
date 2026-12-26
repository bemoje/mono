import { describe } from 'vitest'
import { it } from 'vitest'
import { matDivideRowBy } from '../matDivideRowBy'

describe(matDivideRowBy.name, () => {
  it.todo('should divide by n the values of the row only')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given')
})
