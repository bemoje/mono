import { describe } from 'vitest'
import { it } from 'vitest'
import { matMultiplyColBy } from '../matMultiplyColBy'

describe(matMultiplyColBy.name, () => {
  it.todo('should multiply by n the values of the column only')
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given')
})
