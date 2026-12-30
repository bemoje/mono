import { compareUndefinedLast } from '../../src/internal/compareUndefinedLast'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

const descending = (a: number, b: number) => {
  return b - a
}

describe(compareUndefinedLast.name, () => {
  it('should put undefined after every value, and compare the others as the comparator does', () => {
    expect(compareUndefinedLast(1, 3, descending)).toBe(2)
    expect(compareUndefinedLast(undefined, 3, descending)).toBe(1)
    expect(compareUndefinedLast(3, undefined, descending)).toBe(-1)
    expect(compareUndefinedLast(undefined, undefined, descending)).toBe(0)
    expectTypeOf(compareUndefinedLast<number>).returns.toEqualTypeOf<number>()
  })
})
