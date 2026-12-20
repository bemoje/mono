import { expect } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { pairsOfObject } from './pairsOfObject'

describe(pairsOfObject.name, () => {
  it('should give the own enumerable string-keyed pairs', () => {
    expect(pairsOfObject({ a: 1, b: 2 })).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })
  it('should leave out symbol, inherited and non-enumerable keys', () => {
    const object = Object.create(
      { inherited: 1 },
      {
        shown: { value: 2, enumerable: true },
        hidden: { value: 3, enumerable: false },
        [Symbol('symbol')]: { value: 4, enumerable: true },
      }
    ) as { shown: number }
    expect(pairsOfObject(object)).toEqual([['shown', 2]])
  })
  it('should read an own __proto__ key as an own key', () => {
    const object = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    expect(pairsOfObject(object)).toEqual([
      ['__proto__', 1],
      ['a', 2],
    ])
  })
})
