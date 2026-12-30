import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapIterable } from '../../src/core/flatMapIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumber: () => number
declare const giveTextsLater: () => Promise<string[]>

describe(flatMapIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...flatMapIterable(['ab', 'c'], (word) => {
            return word
          }),
        ],
        ['ab', 'c'],
        'a string, one value'
      )
      assert.deepStrictEqual(
        [
          ...flatMapIterable([1, 2], (value) => {
            return [value, value * 10]
          }),
        ],
        [1, 10, 2, 20],
        'an array'
      )
    }).not.toThrow()
  })
  it('should give what the mapper gives for each value, one after another, in order', () => {
    expect([
      ...flatMapIterable(new Set([1, 2, 3]), (value) => {
        return [value, value * 10]
      }),
    ]).toEqual([1, 10, 2, 20, 3, 30])
    expect([
      ...flatMapIterable([1, 2, 3], (value) => {
        return value === 2 ? [] : [value]
      }),
    ]).toEqual([1, 3])
  })
  it('should take any iterable from the mapper: an array, a Set, a generator, and a string as one value', () => {
    function* generated() {
      yield 3
    }
    const mappers: (() => Iterable<number | string>)[] = [
      () => {
        return [1]
      },
      () => {
        return new Set([2])
      },
      generated,
      () => {
        return 'ab'
      },
    ]
    expect([
      ...flatMapIterable(mappers, (mapper) => {
        return mapper()
      }),
    ]).toEqual([1, 2, 3, 'ab'])
  })
  it('should hand the callback (value, index)', () => {
    const calls: unknown[][] = []
    const result = flatMapIterable(new Set(['a', 'b']), (...args) => {
      calls.push(args)
      return []
    })
    expect([...result]).toEqual([])
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should handle an empty input', () => {
    expect([
      ...flatMapIterable([], () => {
        return [1]
      }),
    ]).toEqual([])
  })
  it('should read its input only as it is asked', () => {
    const log: string[] = []
    function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    const result = flatMapIterable(source(), (value) => {
      log.push(`map${value}`)
      return [value, value]
    })
    expect(log).toEqual([])
    result.next()
    expect(log).toEqual(['read1', 'map1'])
    result.next()
    expect(log).toEqual(['read1', 'map1'])
    result.next()
    expect(log).toEqual(['read1', 'map1', 'read2', 'map2'])
  })
  it('should be its own iterator', () => {
    const result = flatMapIterable([1, 2], (value) => {
      return [value]
    })
    expect(result[Symbol.iterator]()).toBe(result)
    result.next()
    expect([...result]).toEqual([2])
  })

  it('should close its input when the reader stops early', () => {
    let isClosed = false
    function* source() {
      try {
        yield* [1, 2]
      } finally {
        isClosed = true
      }
    }
    const [first] = flatMapIterable(source(), (value) => {
      return [value]
    })
    expect(first).toBe(1)
    expect(isClosed).toBe(true)
  })

  it('should give an iterator that takes the native helpers', () => {
    const result = flatMapIterable(['ab', 'c'], (word) => {
      return word
    })
    expect(result.toArray()).toEqual(['ab', 'c'])
    expectTypeOf(result).toEqualTypeOf<IteratorObject<string, undefined>>()
    expectTypeOf(result.take(1).toArray()).toEqualTypeOf<string[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterable(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<IteratorObject<string, undefined>>()
        expectTypeOf(
          flatMapIterable(numbers, (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<IteratorObject<number, undefined>>()
        expectTypeOf(
          flatMapIterable(['ab'], (word) => {
            return word
          })
        ).toEqualTypeOf<IteratorObject<string, undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterable([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<IteratorObject<1 | 2, undefined>>()
        expectTypeOf(flatMapIterable(set, toTexts)).toEqualTypeOf<IteratorObject<string, undefined>>()
        expectTypeOf(flatMapIterable(generator, toTexts)).toEqualTypeOf<IteratorObject<string, undefined>>()
        expectTypeOf(flatMapIterable('ab', toTexts)).toEqualTypeOf<IteratorObject<string, undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        flatMapIterable(1, toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapIterable(numbers, giveNumber)
        // @ts-expect-error a sync form takes no promise
        flatMapIterable(numbers, giveTextsLater)
        // @ts-expect-error it takes no options
        flatMapIterable(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
