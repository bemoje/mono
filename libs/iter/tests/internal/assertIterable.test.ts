import { assertIterable } from '../../src/internal/assertIterable'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(assertIterable.name, () => {
  it('should take any iterable', () => {
    for (const values of [[], 'ab', new Map(), [].values()]) {
      expect(() => {
        return assertIterable('toObject', values)
      }).not.toThrow()
    }
  })
  it('should refuse anything else, by the name of the function', () => {
    expect(() => {
      return assertIterable('toObject', { a: 1 })
    }).toThrow(new TypeError('toObject takes an iterable, not a plain object.'))
    expect(() => {
      return assertIterable('countValues', null)
    }).toThrow(new TypeError('countValues takes an iterable, not null: for none, give an empty one.'))
    expectTypeOf(assertIterable).parameters.toEqualTypeOf<[name: string, values: unknown]>()
  })
})
