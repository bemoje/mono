import { describe } from 'vitest'
import { it } from 'vitest'
import { matForEachInRow } from '../matForEachInRow'

describe(matForEachInRow.name, () => {
  it.todo('should call the callback with value and col for each value of the row')
  it.todo('should stop when the callback returns false')
  it.todo(
    'should throw a RangeError that names a row that is not there: negative, one past the last, not an integer'
  )
  it.todo('should not change the matrix it is given')
})
