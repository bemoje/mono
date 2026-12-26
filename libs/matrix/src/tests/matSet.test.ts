import { describe } from 'vitest'
import { it } from 'vitest'
import { matSet } from '../matSet'

describe(matSet.name, () => {
  it.todo('should return a copy with the value at the position')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
