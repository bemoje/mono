import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keysOf } from '../keysOf'

describe(keysOf.name, () => {
  it('should behave identically to Object.keys()', () => {
    const obj = { a: 1, b: 2 }
    expect(keysOf(obj)).toEqual(Object.keys(obj))
  })

  it('should handle empty objects gracefully', () => {
    const result = keysOf({})
    expect(result).toEqual([])
  })

  describe('a Map', () => {
    it('should give its keys', () => {
      const map = new Map<string | number, number>([
        ['a', 1],
        [2, 2],
      ])
      expect(keysOf(map)).toEqual(['a', 2])
    })

    it('should give an empty array for an empty Map', () => {
      expect(keysOf(new Map())).toEqual([])
    })
  })

  describe('types', () => {
    it('should type the keys of a Map', () => {
      expectTypeOf(keysOf(new Map<symbol, number>())).toEqualTypeOf<symbol[]>()
    })

    it('should type the keys of an object', () => {
      expectTypeOf(keysOf({ a: 1, b: 'x' })).toEqualTypeOf<('a' | 'b')[]>()
    })
  })
})
