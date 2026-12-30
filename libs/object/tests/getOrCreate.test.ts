import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getOrCreate } from '../src/getOrCreate'
import { it } from 'vitest'
import { vi } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}
const newList = () => {
  return []
}

describe(getOrCreate.name, () => {
  it('examples', () => {
    expect(() => {
      const namesByTeam = new Map<string, string[]>()
      getOrCreate(namesByTeam, 'red', newList).push('Ann')
      getOrCreate(namesByTeam, 'red', newList).push('Bo')
      assert.deepStrictEqual(namesByTeam, new Map([['red', ['Ann', 'Bo']]]), 'a Map')

      const pagesByWord: Record<string, number[]> = {}
      getOrCreate(pagesByWord, 'constructor', newList).push(7)
      assert.deepStrictEqual(Object.entries(pagesByWord), [['constructor', [7]]], 'an object')
    }).not.toThrow()
  })

  describe('a Map', () => {
    it('should give the value of a key that is there, and not call create', () => {
      const create = vi.fn()
      expect(getOrCreate(new Map([['a', 1]]), 'a', create)).toBe(1)
      expect(create).not.toHaveBeenCalled()
    })

    it('should call create once with only the key, store what it gives and return it', () => {
      const map = new Map<string, number>()
      const create = vi.fn(() => {
        return 2
      })
      expect(getOrCreate(map, 'a', create)).toBe(2)
      expect(getOrCreate(map, 'a', create)).toBe(2)
      expect(map).toEqual(new Map([['a', 2]]))
      expect(create.mock.calls).toEqual([['a']])
    })

    it('should take a key as there whose value is undefined or null', () => {
      const map = new Map<string, number | null | undefined>([
        ['a', undefined],
        ['b', null],
      ])
      const create = vi.fn()
      expect(getOrCreate(map, 'a', create)).toBeUndefined()
      expect(getOrCreate(map, 'b', create)).toBeNull()
      expect(create).not.toHaveBeenCalled()
    })

    it('should store an undefined that create gives', () => {
      const map = new Map<string, undefined>()
      expect(
        getOrCreate(map, 'a', () => {
          return undefined
        })
      ).toBeUndefined()
      expect(map.has('a')).toBe(true)
    })

    it('should store nothing when create throws', () => {
      const map = new Map<string, number>()
      expect(() => {
        return getOrCreate(map, 'a', () => {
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
      expect(getOrCreate(map, key, create)).toBe(88)
      expect(getOrCreate(map, key, create)).toBe(88)
      expect(map.get(key)).toBe(88)
      expect(create.mock.calls).toEqual([[key]])
    })
  })

  describe('an object', () => {
    it('should give the value of an own key, also undefined, and not call create', () => {
      const create = vi.fn()
      const object: { a: number; b: undefined } = { a: 42, b: undefined }
      expect(getOrCreate(object, 'a', create)).toBe(42)
      expect(getOrCreate(object, 'b', create)).toBeUndefined()
      expect(create).not.toHaveBeenCalled()
    })

    it('should store what create gives as a plain property, and return it', () => {
      const object: Record<string, number> = {}
      const create = vi.fn(() => {
        return 99
      })
      expect(getOrCreate(object, 'a', create)).toBe(99)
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
      expect(getOrCreate(byNumber, 42, create)).toBe('new')
      expect(getOrCreate(bySymbol, symbol, create)).toBe('new')
      expect(byNumber[42]).toBe('new')
      expect(bySymbol[symbol]).toBe('new')
    })

    it('should not take an inherited member as there', () => {
      for (const key of ['constructor', 'toString', '__proto__']) {
        const object: Record<string, string[]> = {}
        getOrCreate(object, key, newList).push('one')
        getOrCreate(object, key, newList).push('two')
        expect(Object.entries(object)).toEqual([[key, ['one', 'two']]])
        expect(Object.getPrototypeOf(object)).toBe(Object.prototype)
      }
    })

    it('should throw for a frozen object', () => {
      const frozen: Record<string, number> = Object.freeze({})
      expect(() => {
        return getOrCreate(frozen, 'a', () => {
          return 1
        })
      }).toThrow(TypeError)
    })
  })

  describe('an array', () => {
    it('should give the value of an index that is there, also undefined, and not call create', () => {
      const create = vi.fn()
      const array = [10, undefined]
      expect(getOrCreate(array, 0, create)).toBe(10)
      expect(getOrCreate(array, 1, create)).toBeUndefined()
      expect(create).not.toHaveBeenCalled()
    })

    it('should write what create gives at an index past the end, called with only the index', () => {
      const array: string[] = []
      const create = vi.fn((index: number) => {
        return `#${index}`
      })
      expect(getOrCreate(array, 0, create)).toBe('#0')
      expect(getOrCreate(array, 2, create)).toBe('#2')
      expect(array).toHaveLength(3)
      expect(Object.keys(array)).toEqual(['0', '2'])
      expect(create.mock.calls).toEqual([[0], [2]])
    })

    it('should fill a hole', () => {
      const array: number[] = []
      array[1] = 1
      const create = () => {
        return 5
      }
      expect(getOrCreate(array, 0, create)).toBe(5)
      expect(array).toEqual([5, 1])
    })

    it('should throw for an index that no array can have, and write nothing', () => {
      const array = ['a']
      const create = vi.fn()
      for (const index of [-1, 0.5, NaN, Infinity, 2 ** 32 - 1]) {
        expect(() => {
          return getOrCreate(array, index, create)
        }).toThrow(
          new RangeError(
            `The index of an array must be a whole number from 0 to 4294967294, got the number ${index}.`
          )
        )
      }
      expect(() => {
        // @ts-expect-error a string, as `for in` gives it
        return getOrCreate(array, '0', create)
      }).toThrow('got the string 0')
      expect(Reflect.ownKeys(array)).toEqual(['0', 'length'])
      expect(create).not.toHaveBeenCalled()
    })
  })

  describe('types', () => {
    it('should take the type of the value from the collection, not from create', () => {
      typeOnly(() => {
        expectTypeOf(getOrCreate(new Map<string, string[]>(), 'a', newList)).toEqualTypeOf<string[]>()
        const nullable = getOrCreate(new Map<string, number | null>(), 'a', () => {
          return null
        })
        expectTypeOf(nullable).toEqualTypeOf<number | null>()
        const unknown = getOrCreate(new Map<string, unknown>(), 'a', () => {
          return 1
        })
        expectTypeOf(unknown).toEqualTypeOf<unknown>()
        const weak = getOrCreate(new WeakMap<object, string[]>(), {}, newList)
        expectTypeOf(weak).toEqualTypeOf<string[]>()
        const grouped = getOrCreate({} as Record<string, string[]>, 'a', newList)
        expectTypeOf(grouped).toEqualTypeOf<string[]>()
        expectTypeOf(getOrCreate([] as string[][], 0, newList)).toEqualTypeOf<string[]>()
      })
    })

    it('should give the value of one key of an object with values of several types', () => {
      typeOnly(() => {
        const mixed = {} as { name: string; ages: number[] }
        const ages = getOrCreate(mixed, 'ages', (key) => {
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
        getOrCreate(new Map<string, number>(), 'a', text)
        // @ts-expect-error the keys are strings
        getOrCreate(new Map<string, string>(), 1, text)
        // @ts-expect-error a primitive is no key of a WeakMap
        getOrCreate(new WeakMap<object, string>(), 'a', text)
        // @ts-expect-error nor is the name of a method of it
        getOrCreate(new WeakMap<object, string>(), 'has', text)
        // @ts-expect-error nor of a Map
        getOrCreate(new Map<number, string>(), 'has', text)
        // @ts-expect-error a Promise is to be awaited first
        getOrCreate(Promise.resolve({ a: 'x' }), 'then', text)
        // @ts-expect-error no such key
        getOrCreate({ a: 'x' }, 'b', text)
        // @ts-expect-error a text is no number
        getOrCreate([1], 0, text)
        // @ts-expect-error a key that is no index
        getOrCreate(['x'], 'length', text)
        // @ts-expect-error it writes to the array
        getOrCreate(['x'] as readonly string[], 0, text)
      })
    })
  })
})
