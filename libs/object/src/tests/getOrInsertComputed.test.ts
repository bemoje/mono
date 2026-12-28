import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getOrInsertComputed } from '../getOrInsertComputed'
import { it } from 'vitest'
import { vi } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}
const newList = () => {
  return []
}

describe(getOrInsertComputed.name, () => {
  it('examples', () => {
    expect(() => {
      const namesByTeam = new Map<string, string[]>()
      getOrInsertComputed(namesByTeam, 'red', newList).push('Ann')
      getOrInsertComputed(namesByTeam, 'red', newList).push('Bo')
      assert.deepStrictEqual(namesByTeam, new Map([['red', ['Ann', 'Bo']]]), 'a Map')

      const pagesByWord: Record<string, number[]> = {}
      getOrInsertComputed(pagesByWord, 'constructor', newList).push(7)
      assert.deepStrictEqual(Object.entries(pagesByWord), [['constructor', [7]]], 'an object')
    }).not.toThrow()
  })

  describe('a Map', () => {
    it('should give the value of a key that is there, and not call create', () => {
      const create = vi.fn()
      expect(getOrInsertComputed(new Map([['a', 1]]), 'a', create)).toBe(1)
      expect(create).not.toHaveBeenCalled()
    })

    it('should call create once with only the key, store what it gives and return it', () => {
      const map = new Map<string, number>()
      const create = vi.fn(() => {
        return 2
      })
      expect(getOrInsertComputed(map, 'a', create)).toBe(2)
      expect(getOrInsertComputed(map, 'a', create)).toBe(2)
      expect(map).toEqual(new Map([['a', 2]]))
      expect(create.mock.calls).toEqual([['a']])
    })

    it('should take a key as there whose value is undefined or null', () => {
      const map = new Map<string, number | null | undefined>([
        ['a', undefined],
        ['b', null],
      ])
      const create = vi.fn()
      expect(getOrInsertComputed(map, 'a', create)).toBeUndefined()
      expect(getOrInsertComputed(map, 'b', create)).toBeNull()
      expect(create).not.toHaveBeenCalled()
    })

    it('should store an undefined that create gives', () => {
      const map = new Map<string, undefined>()
      expect(
        getOrInsertComputed(map, 'a', () => {
          return undefined
        })
      ).toBeUndefined()
      expect(map.has('a')).toBe(true)
    })

    it('should store nothing when create throws', () => {
      const map = new Map<string, number>()
      expect(() => {
        return getOrInsertComputed(map, 'a', () => {
          throw new Error('no value')
        })
      }).toThrow('no value')
      expect(map.size).toBe(0)
    })
  })

  describe('a WeakMap', () => {
    it('should give the value of a key that is there, else store and give the one of create', () => {
      const key = {}
      const map = new WeakMap<object, number>()
      const create = vi.fn(() => {
        return 88
      })
      expect(getOrInsertComputed(map, key, create)).toBe(88)
      expect(getOrInsertComputed(map, key, create)).toBe(88)
      expect(map.get(key)).toBe(88)
      expect(create.mock.calls).toEqual([[key]])
    })
  })

  describe('an object', () => {
    it('should give the value of an own key, also undefined, and not call create', () => {
      const create = vi.fn()
      const object: { a: number; b: undefined } = { a: 42, b: undefined }
      expect(getOrInsertComputed(object, 'a', create)).toBe(42)
      expect(getOrInsertComputed(object, 'b', create)).toBeUndefined()
      expect(create).not.toHaveBeenCalled()
    })

    it('should store what create gives as a plain property, and return it', () => {
      const object: Record<string, number> = {}
      const create = vi.fn(() => {
        return 99
      })
      expect(getOrInsertComputed(object, 'a', create)).toBe(99)
      expect(create.mock.calls).toEqual([['a']])
      expect(Object.getOwnPropertyDescriptor(object, 'a')).toEqual({
        value: 99,
        configurable: true,
        enumerable: true,
        writable: true,
      })
    })

    it('should take a number and a symbol as key', () => {
      const symbol = Symbol('s')
      const byNumber: Record<number, string> = {}
      const bySymbol: { [symbol]?: string } = {}
      const create = () => {
        return 'new'
      }
      expect(getOrInsertComputed(byNumber, 42, create)).toBe('new')
      expect(getOrInsertComputed(bySymbol, symbol, create)).toBe('new')
      expect(byNumber[42]).toBe('new')
      expect(bySymbol[symbol]).toBe('new')
    })

    it('should not take an inherited member as there', () => {
      for (const key of ['constructor', 'toString', '__proto__']) {
        const object: Record<string, string[]> = {}
        getOrInsertComputed(object, key, newList).push('one')
        getOrInsertComputed(object, key, newList).push('two')
        expect(Object.entries(object)).toEqual([[key, ['one', 'two']]])
        expect(Object.getPrototypeOf(object)).toBe(Object.prototype)
      }
    })

    it('should throw for a frozen object', () => {
      const frozen: Record<string, number> = Object.freeze({})
      expect(() => {
        return getOrInsertComputed(frozen, 'a', () => {
          return 1
        })
      }).toThrow(TypeError)
    })
  })

  describe('types', () => {
    it('should take the type of the value from the collection, not from create', () => {
      typeOnly(() => {
        expectTypeOf(getOrInsertComputed(new Map<string, string[]>(), 'a', newList)).toEqualTypeOf<string[]>()
        const nullable = getOrInsertComputed(new Map<string, number | null>(), 'a', () => {
          return null
        })
        expectTypeOf(nullable).toEqualTypeOf<number | null>()
        const unknown = getOrInsertComputed(new Map<string, unknown>(), 'a', () => {
          return 1
        })
        expectTypeOf(unknown).toEqualTypeOf<unknown>()
        const weak = getOrInsertComputed(new WeakMap<object, string[]>(), {}, newList)
        expectTypeOf(weak).toEqualTypeOf<string[]>()
        const grouped = getOrInsertComputed({} as Record<string, string[]>, 'a', newList)
        expectTypeOf(grouped).toEqualTypeOf<string[]>()
      })
    })

    it('should give the value of one key of an object with values of several types', () => {
      typeOnly(() => {
        const mixed = {} as { name: string; ages: number[] }
        const ages = getOrInsertComputed(mixed, 'ages', (key) => {
          expectTypeOf(key).toEqualTypeOf<'ages'>()
          return []
        })
        expectTypeOf(ages).toEqualTypeOf<number[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        const text = () => {
          return 'text'
        }
        // @ts-expect-error a text is no number
        getOrInsertComputed(new Map<string, number>(), 'a', text)
        // @ts-expect-error the keys are strings
        getOrInsertComputed(new Map<string, string>(), 1, text)
        // @ts-expect-error a primitive is no key of a WeakMap
        getOrInsertComputed(new WeakMap<object, string>(), 'a', text)
        // @ts-expect-error no such key
        getOrInsertComputed({ a: 'x' }, 'b', text)
        // @ts-expect-error an array is no plain object
        getOrInsertComputed(['x'], 0, text)
      })
    })
  })
})
