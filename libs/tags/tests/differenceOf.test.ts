import { describe } from 'vitest'
import { differenceOf } from '../src/differenceOf'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(differenceOf.name, () => {
  it('should give the paths that no other list has', () => {
    expect(differenceOf(['a', 'b', 'c', 'a'], ['b'], new Set(['c']))).toEqual(['a'])
    expect(differenceOf(['a'])).toEqual(['a'])
  })
})
