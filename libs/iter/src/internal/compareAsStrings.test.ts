import assert from 'node:assert'
import { expect } from 'vitest'
import { compareAsStrings } from './compareAsStrings'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(compareAsStrings.name, () => {
  it('should order as toSorted with no comparator does', () => {
    const values = [10, 9, 1, 'b', 'a', true, null, 'B']
    expect([...values].sort(compareAsStrings)).toEqual(values.toSorted())
    expect(compareAsStrings(1, '1')).toBe(0)
  })
  it('should put undefined last', () => {
    expect(compareAsStrings(undefined, 'a')).toBeGreaterThan(0)
    expect(compareAsStrings('a', undefined)).toBeLessThan(0)
    expect(compareAsStrings(undefined, undefined)).toBe(0)
    expect(compareAsStrings('z', undefined)).toBeLessThan(0)
    expect(compareAsStrings(undefined, 'z')).toBeGreaterThan(0)
  })
})
