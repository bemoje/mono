import { describe } from 'vitest'
import { it } from 'vitest'
import { matSubtractColBy } from '../matSubtractColBy'

describe(matSubtractColBy.name, () => {
  it.todo('should subtract n from the values of the column only')
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given, nor share a row with it')
})
