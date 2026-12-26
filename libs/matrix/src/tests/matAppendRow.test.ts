import { describe } from 'vitest'
import { it } from 'vitest'
import { matAppendRow } from '../matAppendRow'

describe(matAppendRow.name, () => {
  it.todo('should add the values as the last row')
  it.todo('should add a row of zeros when no values are given')
  it.todo('should not keep the array given, so a later change of it does not change the matrix')
  it.todo('should throw a RangeError for too few or too many values')
  it.todo('should not change the matrix it is given, nor share a row with it')
})
