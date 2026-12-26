import { describe } from 'vitest'
import { it } from 'vitest'
import { matMultiplyRowBy } from '../matMultiplyRowBy'

describe(matMultiplyRowBy.name, () => {
  it.todo('should multiply only the values of the row by n')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
