import { describe } from 'vitest'
import { it } from 'vitest'
import { matHas } from '../matHas'

describe(matHas.name, () => {
  it.todo('should be true for the first and the last position')
  it.todo('should be false for a row or column that is negative, one past the last or not an integer')
  it.todo('should not change the matrix it is given')
})
