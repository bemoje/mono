import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keysOfEach } from '../../src/internal/keysOfEach'

const helper = () => {}

describe(keysOfEach.name, () => {
  it('should give the keys of each object', () => {
    const result = keysOfEach('fn', helper, [{ a: 1, 2: 'x', [Symbol('s')]: 1 }, {}, Object.create(null)])
    expect(result).toEqual([['2', 'a'], [], []])
    expectTypeOf(result).toEqualTypeOf<string[][]>()
  })

  it('should give an empty array for one', () => {
    expect(keysOfEach('fn', helper, [])).toEqual([])
  })

  it('should say whether the collection or what it holds is refused', () => {
    expect(() => {
      return keysOfEach('fn', helper, { a: 1 })
    }).toThrow(new TypeError('fn takes an array, not a plain object.'))
    expect(() => {
      return keysOfEach('fn', helper, [{ a: 1 }, new Map()])
    }).toThrow(new TypeError('The array of fn takes a plain object, not a Map.'))
    const withHole: unknown[] = [{ a: 1 }]
    withHole[2] = { b: 1 }
    expect(() => {
      return keysOfEach('fn', helper, withHole)
    }).toThrow(new TypeError('The array of fn takes a plain object, not undefined: for none, give an empty one.'))
  })
})
