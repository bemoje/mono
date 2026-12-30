import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { hasOwn } from '../src/hasOwn'
import { it } from 'vitest'

describe(hasOwn.name, () => {
  it('should tell whether the object has the property', () => {
    const obj = { name: 'John', age: undefined }
    expect(hasOwn(obj, 'name')).toBe(true)
    expect(hasOwn(obj, 'age')).toBe(true)
    expect(hasOwn(obj, 'city')).toBe(false)
  })

  it('should not find an inherited property', () => {
    expect(hasOwn({}, 'toString')).toBe(false)
    expect(hasOwn({}, 'constructor')).toBe(false)
    expect(hasOwn(Object.create({ a: 1 }), 'a')).toBe(false)
  })

  it('should take a symbol, a number and a key that is not enumerable', () => {
    const sym = Symbol('s')
    expect(hasOwn({ [sym]: 1 }, sym)).toBe(true)
    expect(hasOwn(['a'], 0)).toBe(true)
    expect(hasOwn(['a'], 1)).toBe(false)
    expect(hasOwn([], 'length')).toBe(true)
  })

  it('should work for an object without a prototype, or with an own hasOwnProperty', () => {
    expect(hasOwn(Object.assign(Object.create(null), { a: 1 }), 'a')).toBe(true)
    const liar = {
      hasOwnProperty: () => {
        return true
      },
    }
    expect(hasOwn(liar, 'a')).toBe(false)
  })

  describe('type', () => {
    it('should narrow the key to a key of the object', () => {
      const labels = { a: 'A', b: 'B' }
      const word: string = 'a'
      const label = hasOwn(labels, word) ? labels[word] : 'none'
      expect(label).toBe('A')
      expectTypeOf(label).toEqualTypeOf<string>()
      if (hasOwn(labels, word)) {
        expectTypeOf(word).toEqualTypeOf<'a' | 'b'>()
      } else {
        expectTypeOf(word).toEqualTypeOf<string>()
      }
    })

    it('should leave the key of a record of any string key a string, also where it is missing', () => {
      const counts: Record<string, number> = {}
      const word: string = 'a'
      if (!hasOwn(counts, word)) {
        expectTypeOf(word).toEqualTypeOf<string>()
        counts[word] = 1
      }
      expect(counts).toEqual({ a: 1 })
    })

    it('should leave the key of a record of any number key, and of an array, as it is, also where it is missing', () => {
      const names: Record<number, string> = {}
      const id: number = 1
      if (!hasOwn(names, id)) {
        expectTypeOf(id).toEqualTypeOf<number>()
        names[id] = 'Ann'
      }
      expect(names).toEqual({ 1: 'Ann' })
      const words = ['a']
      if (!hasOwn(words, id)) {
        expectTypeOf(id).toEqualTypeOf<number>()
        words[id] = 'b'
      }
      expect(words).toEqual(['a', 'b'])
      expectTypeOf(hasOwn(names, id)).toEqualTypeOf<boolean>()
    })

    it('should leave the key of a record of any symbol key a symbol, also where it is missing', () => {
      const marks: Record<symbol, number> = {}
      const mark: symbol = Symbol('mark')
      if (!hasOwn(marks, mark)) {
        expectTypeOf(mark).toEqualTypeOf<symbol>()
        marks[mark] = 1
      }
      expect(marks).toEqual({ [mark]: 1 })
    })
  })
})
