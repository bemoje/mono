import { describe } from 'vitest'
import { expect } from 'vitest'
import { intersectionOf } from '../src/intersectionOf'
import { it } from 'vitest'

describe(intersectionOf.name, () => {
  it('should give the paths every list has', () => {
    expect(intersectionOf(['a', 'b', 'c', 'a'], ['c', 'a'], new Set(['a', 'c', 'd']))).toEqual(['a', 'c'])
    expect(intersectionOf(['a'])).toEqual(['a'])
    expect(intersectionOf()).toEqual([])
  })
})
