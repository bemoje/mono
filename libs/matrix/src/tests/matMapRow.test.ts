import { describe } from 'vitest'
import { it } from 'vitest'
import { matMapRow } from '../matMapRow'

describe(matMapRow.name, () => {
  it.todo('should replace only the values of the row')
  it.todo('should give the callback value and col')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
