import type { Kind } from '../../src/internal/Kind'
import type { Pair } from '../../src/internal/Pair'
import { KINDS } from '../../src/internal/KINDS'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('KINDS', () => {
  it('should open each kind to pairs and close them to a new one of it', () => {
    const array = ['x', 'y']
    expect([...KINDS.array.pairs(array)]).toEqual([
      [0, 'x'],
      [1, 'y'],
    ])
    const map = new Map([['a', 1]])
    expect([...KINDS.map.pairs(map)]).toEqual([['a', 1]])
    const set = new Set(['x'])
    expect([...KINDS.set.pairs(set)]).toEqual([['x', 'x']])
    const object = { a: 1 }
    expect([...KINDS.object.pairs(object)]).toEqual([['a', 1]])

    const collections = { array, map, set, object }
    for (const name of ['array', 'map', 'set', 'object'] as const) {
      const collection = collections[name]
      const copy = KINDS[name].of(KINDS[name].pairs(collection))
      expect(copy).toEqual(collection)
      expect(copy).not.toBe(collection)
    }
  })

  it('should skip a hole of an array', () => {
    const sparse: string[] = []
    sparse[1] = 'x'
    expect([...KINDS.array.pairs(sparse)]).toEqual([[1, 'x']])
  })

  it('should close pairs by their values to an array and a Set, by their keys to a Map and an object', () => {
    const pairs: Pair[] = [
      ['a', 1],
      ['b', 1],
      ['a', 2],
    ]
    expect(KINDS.array.of(pairs)).toEqual([1, 1, 2])
    expect(KINDS.set.of(pairs)).toEqual(new Set([1, 2]))
    expect(KINDS.map.of(pairs)).toEqual(
      new Map([
        ['a', 2],
        ['b', 1],
      ])
    )
    expect(KINDS.object.of(pairs)).toEqual({ a: 2, b: 1 })
  })

  it('should open a Map and a Set in the order that a subclass iterates in', () => {
    class NewestFirst extends Set<number> {
      override [Symbol.iterator]() {
        return Array.from(super.values()).reverse().values()
      }
    }
    class NewestKeyFirst extends Map<string, number> {
      override [Symbol.iterator]() {
        return Array.from(super.entries()).reverse().values()
      }
    }
    expect([...KINDS.set.pairs(new NewestFirst([1, 2]))]).toEqual([
      [2, 2],
      [1, 1],
    ])
    const map = new NewestKeyFirst().set('a', 1).set('b', 2)
    expect([...KINDS.map.pairs(map)]).toEqual([
      ['b', 2],
      ['a', 1],
    ])
  })

  it('should open an object to its own enumerable string keys', () => {
    const object = Object.create(
      { inherited: 1 },
      {
        shown: { value: 2, enumerable: true },
        hidden: { value: 3, enumerable: false },
        [Symbol('symbol')]: { value: 4, enumerable: true },
      }
    ) as object
    expect(KINDS.object.pairs(object)).toEqual([['shown', 2]])
  })

  it('should keep an own __proto__ key as an own key', () => {
    const object = JSON.parse('{"__proto__": 1, "a": 2}') as object
    const copy = KINDS.object.of(KINDS.object.pairs(object)) as object
    expect(Object.keys(copy)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(copy)).toBe(Object.prototype)
  })

  it('should be a Kind each', () => {
    expectTypeOf<keyof typeof KINDS>().toEqualTypeOf<'array' | 'map' | 'set' | 'object'>()
    expectTypeOf(KINDS.set).toEqualTypeOf<Kind>()
  })
})
