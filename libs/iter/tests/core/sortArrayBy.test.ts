import assert from 'node:assert'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayBy } from '../../src/core/sortArrayBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
  born: Date
  id: bigint
  isAdmin: boolean
  nickname?: string
  score?: number
  friend: { name: string }
}
declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const users: User[]
declare const pairs: [string, number][]
declare const words: string[]
declare const toNumber: () => number
declare const toText: () => string
declare const toBoolean: () => boolean
declare const toObject: () => object
declare const toLater: () => Promise<number>

const bo = { name: 'Bo', country: 'DK', age: 7 }
const annOfSweden = { name: 'Ann', country: 'SE', age: 31 }
const annOfDenmark = { name: 'Ann', country: 'DK', age: 100 }
const people = [bo, annOfSweden, annOfDenmark]
const byName = (person: { name: string }) => {
  return person.name
}
const byCountry = (person: { country: string }) => {
  return person.country
}
const itself = <T>(value: T) => {
  return value
}

describe(sortArrayBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(sortArrayBy(['b', 'c', 'a'], itself), ['a', 'b', 'c'], 'by a string')
      assert.deepStrictEqual(
        sortArrayBy(people, 'name', { by: 'age', numeric: true }),
        [annOfSweden, annOfDenmark, bo],
        'by a name, then by a number'
      )
      assert.deepStrictEqual(
        sortArrayBy(['file10', 'file2'], { by: itself, natural: true }),
        ['file2', 'file10'],
        'by the digits of a string'
      )
    }).not.toThrow()
  })
  it('should order the values by the strings of what a key gives, as toSorted does, with no method', () => {
    const mixed = ['10', '9', '100', 'b', 'B', true, null]
    expect(sortArrayBy(mixed, itself)).toEqual(mixed.toSorted())
    expect(sortArrayBy(['10', '9', '100'], itself)).toEqual(['10', '100', '9'])
    // @ts-expect-error a number needs numeric, but the order is the native one
    expect(sortArrayBy([10, 9, 100], itself)).toEqual([10, 100, 9])
  })
  it('should put a value whose rank is undefined last', () => {
    expect(sortArrayBy(['b', undefined, 'a'], itself)).toEqual(['a', 'b', undefined])
    expect(sortArrayBy(['b', undefined, 'a'], { by: itself, descending: true })).toEqual(['b', 'a', undefined])
  })
  it('should compare numbers, bigints and Dates by value when a key is numeric', () => {
    expect(sortArrayBy([10, 9, 100], { by: itself, numeric: true })).toEqual([9, 10, 100])
    expect(
      sortArrayBy([1, 2, 3], {
        by: (value) => {
          return BigInt(-value)
        },
        numeric: true,
      })
    ).toEqual([3, 2, 1])
    expect(sortArrayBy([new Date(20), new Date(10)], { by: itself, numeric: true })).toEqual([
      new Date(10),
      new Date(20),
    ])
  })
  it('should put a NaN rank and an invalid Date last when a key is numeric, also when it is descending', () => {
    expect(sortArrayBy([Number.NaN, 1, 2], { by: itself, numeric: true })).toEqual([1, 2, Number.NaN])
    expect(sortArrayBy([Number.NaN, 1, 2], { by: itself, numeric: true, descending: true })).toEqual([
      2,
      1,
      Number.NaN,
    ])
    const invalid = new Date(Number.NaN)
    expect(sortArrayBy([invalid, new Date(10)], { by: itself, numeric: true })).toEqual([new Date(10), invalid])
  })
  it('should order runs of digits by their value when a key is natural', () => {
    const names = ['file10', 'file2', 'file1']
    expect(sortArrayBy(names, { by: itself, natural: true })).toEqual(['file1', 'file2', 'file10'])
    expect(sortArrayBy(names, itself)).toEqual(['file1', 'file10', 'file2'])
  })
  it('should compare the strings of a key as its locale does', () => {
    const letters = ['z', 'ä', 'a']
    expect(sortArrayBy(letters, { by: itself, locale: 'de' })).toEqual(['a', 'ä', 'z'])
    expect(sortArrayBy(letters, itself)).toEqual(['a', 'z', 'ä'])
    expect(sortArrayBy(['ä10', 'ä2'], { by: itself, locale: 'de', natural: true })).toEqual(['ä2', 'ä10'])
  })
  it('should order by a later key the values that the earlier keys rank the same', () => {
    expect(sortArrayBy(people, byName, byCountry)).toEqual([annOfDenmark, annOfSweden, bo])
    expect(sortArrayBy(people, byCountry, byName)).toEqual([annOfDenmark, bo, annOfSweden])
  })
  it('should turn the order of a key around when it is descending', () => {
    expect(sortArrayBy(people, byName, { by: byCountry, descending: true })).toEqual([
      annOfSweden,
      annOfDenmark,
      bo,
    ])
    expect(sortArrayBy(people, { by: byName, descending: true }, byCountry)).toEqual([
      bo,
      annOfDenmark,
      annOfSweden,
    ])
  })
  it('should take the name of a property of the value as a key, alone or with an order', () => {
    expect(sortArrayBy(people, 'name', 'country')).toEqual([annOfDenmark, annOfSweden, bo])
    expect(sortArrayBy(people, 'name', { by: 'country', descending: true })).toEqual([
      annOfSweden,
      annOfDenmark,
      bo,
    ])
    expect(sortArrayBy(people, { by: 'age', numeric: true })).toEqual([bo, annOfSweden, annOfDenmark])
    expect(sortArrayBy(['ccc', 'a', 'bb'], { by: 'length', numeric: true })).toEqual(['a', 'bb', 'ccc'])
  })
  it('should keep the order of values that every key ranks the same', () => {
    const twins = [{ ...bo }, { ...bo }]
    const sorted = sortArrayBy(twins, byName, byCountry)
    expect(sorted[0]).toBe(twins[0])
    expect(sorted[1]).toBe(twins[1])
  })
  it('should call each selector once for each value, and hand it (value, index, array)', () => {
    const first = vi.fn(byName)
    const second = vi.fn(byCountry)
    sortArrayBy(people, first, { by: second, descending: true })
    expect(first.mock.calls).toEqual([
      [bo, 0, people],
      [annOfSweden, 1, people],
      [annOfDenmark, 2, people],
    ])
    expect(second.mock.calls).toEqual(first.mock.calls)
  })
  it('should put a hole last, as undefined, and call no selector for it', () => {
    const sparse: string[] = []
    sparse[1] = 'b'
    sparse[3] = 'a'
    sparse.length = 4
    const select = vi.fn((word: string) => {
      return word
    })
    const sorted = sortArrayBy(sparse, select)
    expect(sorted).toEqual(['a', 'b', undefined, undefined])
    expect(Object.keys(sorted)).toHaveLength(4)
    expect(select).toHaveBeenCalledTimes(2)
  })
  it('should give a new array and leave the input unchanged', () => {
    const array = ['b', 'a']
    const result = sortArrayBy(array, itself)
    expect(result).toEqual(['a', 'b'])
    expect(result).not.toBe(array)
    expect(array).toEqual(['b', 'a'])
    const one = ['a']
    expect(sortArrayBy(one, itself)).not.toBe(one)
  })
  it('should handle an empty input', () => {
    expect(sortArrayBy([] as string[], itself)).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(numbers, { by: itself, numeric: true })).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, String)).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, toBoolean)).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(readonlyNumbers, toText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy([2, 1] as const, toText)).toEqualTypeOf<(2 | 1)[]>()
      })
    })

    it('should hand the callback its parameters, alone or as by', () => {
      typeOnly(() => {
        sortArrayBy(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return String(value)
        })
        sortArrayBy(words, {
          by: (word, index, array) => {
            expectTypeOf(word).toEqualTypeOf<string>()
            expectTypeOf(index).toEqualTypeOf<number>()
            expectTypeOf(array).toEqualTypeOf<readonly string[]>()
            return word
          },
          natural: true,
          locale: 'da',
        })
      })
    })

    it('should take several keys, each with the method that fits what it gives', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(numbers, toText, { by: toBoolean, descending: true })).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, { by: toNumber, numeric: true })).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, { by: BigInt, numeric: true, descending: true })).toEqualTypeOf<
          number[]
        >()
        expectTypeOf(sortArrayBy(numbers, { by: toText, natural: true })).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, { by: toText, locale: true })).toEqualTypeOf<number[]>()
      })
    })

    it('should take the name of a property, with the method that fits what it holds', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(users, 'name', 'isAdmin', 'nickname')).toEqualTypeOf<User[]>()
        expectTypeOf(sortArrayBy(users, { by: 'age', numeric: true })).toEqualTypeOf<User[]>()
        expectTypeOf(sortArrayBy(users, { by: 'born', numeric: true }, { by: 'id', numeric: true })).toEqualTypeOf<
          User[]
        >()
        expectTypeOf(sortArrayBy(users, { by: 'name', natural: true, locale: 'da' })).toEqualTypeOf<User[]>()
        expectTypeOf(sortArrayBy(words, { by: 'length', numeric: true })).toEqualTypeOf<string[]>()
        expectTypeOf(sortArrayBy(pairs, '0', { by: '1', numeric: true })).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take a rank that may be undefined with each method', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(users, { by: 'score', numeric: true })).toEqualTypeOf<User[]>()
        expectTypeOf(sortArrayBy(users, { by: 'nickname', natural: true })).toEqualTypeOf<User[]>()
        expectTypeOf(sortArrayBy(users, { by: 'nickname', locale: true })).toEqualTypeOf<User[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayBy(new Set([1]), toText)
        // @ts-expect-error a number needs numeric
        sortArrayBy(numbers, toNumber)
        // @ts-expect-error a bigint needs numeric
        sortArrayBy(numbers, BigInt)
        // @ts-expect-error a property that holds a Date needs numeric
        sortArrayBy(users, 'born')
        // @ts-expect-error a number needs numeric in a key with an order too
        sortArrayBy(numbers, { by: toNumber, descending: true })
        // @ts-expect-error it takes at least one key
        sortArrayBy(numbers)
        // @ts-expect-error an object has no string to be ordered by
        sortArrayBy(numbers, toObject)
        // @ts-expect-error a sync form takes no promise
        sortArrayBy(numbers, toLater)
        // @ts-expect-error the value has no such property
        sortArrayBy(users, 'nam')
        // @ts-expect-error a property that holds an object has no string to be ordered by
        sortArrayBy(users, 'friend')
        // @ts-expect-error a number has no property to be ordered by
        sortArrayBy(numbers, 'toFixed')
        // @ts-expect-error numeric is for a number, a bigint or a Date
        sortArrayBy(numbers, { by: toText, numeric: true })
        // @ts-expect-error numeric is for a property that holds a number, a bigint or a Date
        sortArrayBy(users, { by: 'name', numeric: true })
        // @ts-expect-error natural is for a string
        sortArrayBy(numbers, { by: toNumber, natural: true })
        // @ts-expect-error natural is for a property that holds a string
        sortArrayBy(users, { by: 'age', natural: true })
        // @ts-expect-error locale is for a string
        sortArrayBy(numbers, { by: toNumber, locale: 'da' })
        // @ts-expect-error a key is numeric or natural, not both
        sortArrayBy(words, { by: toText, numeric: true, natural: true })
        // @ts-expect-error a key has no such option
        sortArrayBy(numbers, { by: toText, descendng: true })
        // @ts-expect-error it takes no options
        sortArrayBy(numbers, toText, { concurrency: 2 })
      })
    })
  })
})
