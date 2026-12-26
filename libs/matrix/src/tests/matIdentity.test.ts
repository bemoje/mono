import { describe } from 'vitest'
import { it } from 'vitest'
import { matIdentity } from '../matIdentity'

describe(matIdentity.name, () => {
  it.todo('should make a square matrix with ones on the diagonal and zeros elsewhere')
  it.todo('should make [[1]] for size one')
  it.todo('should throw a RangeError that names size when it is not a positive integer')
})
