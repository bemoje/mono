import { describe } from 'vitest'
import { it } from 'vitest'
import { matForEachInCol } from '../matForEachInCol'

describe(matForEachInCol.name, () => {
  it.todo('should call the callback with value and row for each value of the column')
  it.todo('should stop when the callback returns false')
  it.todo(
    'should throw a RangeError that names a column that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given')
})
