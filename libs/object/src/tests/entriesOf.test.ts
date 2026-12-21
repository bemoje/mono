import { describe } from 'vitest'
import { entriesOf } from '../entriesOf'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(entriesOf.name, () => {
  it('should behave identically to Object.entries()', () => {
    const obj = { a: 1, b: 2 }
    expect(entriesOf(obj)).toEqual(Object.entries(obj))
  })

  it('should handle empty objects gracefully', () => {
    const result = entriesOf({})
    expect(result).toEqual([])
  })

  describe('a Map', () => {
    it('should give its entries', () => {
      const map = new Map([
        ['a', 1],
        [2, 'b'],
      ] as [string | number, number | string][])
      expect(entriesOf(map)).toEqual([
        ['a', 1],
        [2, 'b'],
      ])
    })

    it('should give an empty array for an empty Map', () => {
      expect(entriesOf(new Map())).toEqual([])
    })
  })

  describe('types', () => {
    it('should type the entries of a Map', () => {
      expectTypeOf(entriesOf(new Map<string, number>())).toEqualTypeOf<[string, number][]>()
    })

    it('should type the entries of an object', () => {
      expectTypeOf(entriesOf({ a: 1, b: 'x' })).toEqualTypeOf<['a' | 'b', string | number][]>()
    })
  })
})
