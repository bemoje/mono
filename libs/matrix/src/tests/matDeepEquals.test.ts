import { describe } from 'vitest'
import { it } from 'vitest'
import { matDeepEquals } from '../matDeepEquals'

describe(matDeepEquals.name, () => {
  it.todo('should be true for the same dimensions and values')
  it.todo('should be false for one value that differs')
  it.todo('should be false for a larger matrix that starts with the same values, in rows or in cols')
  it.todo('should be false for a smaller matrix')
  it.todo('should not change the matrix it is given')
})
