import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { groupOf } from '../../src/internal/groupOf'
import { it } from 'vitest'

describe(groupOf.name, () => {
  it('should give a string as one value and any other iterable as it is', () => {
    expect(groupOf('ab')).toEqual(['ab'])
    expect(groupOf('')).toEqual([''])
    const set = new Set([1])
    expect(groupOf(set)).toBe(set)
    expectTypeOf(groupOf(set)).toEqualTypeOf<Iterable<number>>()
    expectTypeOf(groupOf('ab')).toEqualTypeOf<Iterable<string>>()
  })
})
