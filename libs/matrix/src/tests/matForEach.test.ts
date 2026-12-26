import { describe } from 'vitest'
import { it } from 'vitest'
import { matForEach } from '../matForEach'

describe(matForEach.name, () => {
  it.todo('should call the callback with value, row and col, row by row')
  it.todo('should stop when the callback returns false, also within the first row')
  it.todo('should go on when the callback returns true or nothing')
  it.todo('should not change the matrix it is given')
})
