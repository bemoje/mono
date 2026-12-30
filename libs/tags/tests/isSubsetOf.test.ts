import { describe } from 'vitest'
import { expect } from 'vitest'
import { isSubsetOf } from '../src/isSubsetOf'
import { it } from 'vitest'

describe(isSubsetOf.name, () => {
  it('should tell whether every path of one list is in the other', () => {
    expect(isSubsetOf(['a'], ['a', 'b'])).toBe(true)
    expect(isSubsetOf(['a', 'c'], ['a', 'b'])).toBe(false)
    expect(isSubsetOf([], [])).toBe(true)
  })
})
