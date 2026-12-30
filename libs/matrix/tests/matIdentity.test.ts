import { expectRangeError } from './helpers/expectRangeError'
import { NOT_POSITIVE_INTEGERS } from './helpers/NOT_POSITIVE_INTEGERS'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matIdentity } from '../src/matIdentity'

describe(matIdentity.name, () => {
  it('should make a square matrix with ones on the diagonal and zeros elsewhere', () => {
    expect(matIdentity(3)).toStrictEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ])
  })

  it('should make [[1]] for size one', () => {
    expect(matIdentity(1)).toStrictEqual([[1]])
  })

  it('should throw a RangeError that names size when it is not a positive integer', () => {
    for (const size of NOT_POSITIVE_INTEGERS) {
      expectRangeError(() => {
        return matIdentity(size)
      }, `size to be a positive integer, got ${size}`)
    }
  })
})
