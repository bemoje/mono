import { describe } from 'vitest'
import { it } from 'vitest'
import { matMapCol } from '../matMapCol'

describe(matMapCol.name, () => {
  it.todo('should replace only the values of the column')
  it.todo('should give the callback value and row')
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
