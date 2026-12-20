import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapIterable } from './mapIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>

describe(mapIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...mapIterable(new Set([1, 2, 3]), (value) => {
            return value * 10
          }),
        ],
        [10, 20, 30],
        'times ten'
      )
    }).not.toThrow()
  })
  it('should map each value, in order', () => {
    expect([
      ...mapIterable([3, 1, 2], (value) => {
        return value * 10
      }),
    ]).toEqual([30, 10, 20])
  })
  it('should hand the callback (value, index)', () => {
    const seen: [string, number][] = []
    mapIterable(['a', 'b'], (value, index) => {
      seen.push([value, index])
    }).next()
    expect(seen).toEqual([['a', 0]])
    expect([
      ...mapIterable(['a', 'b'], (value, index) => {
        return `${value}${index}`
      }),
    ]).toEqual(['a0', 'b1'])
  })
  it('should handle an empty input', () => {
    expect([
      ...mapIterable([], () => {
        return 1
      }),
    ]).toEqual([])
  })
  it('should read its input only as it is asked', () => {
    const pulled: number[] = []
    function* source() {
      for (const value of [1, 2, 3]) {
        pulled.push(value)
        yield value
      }
    }
    const result = mapIterable(source(), (value) => {
      return value * 10
    })
    expect(pulled).toEqual([])
    expect(result.next().value).toBe(10)
    expect(pulled).toEqual([1])
  })
  it('should be its own iterator', () => {
    const result = mapIterable([1, 2], (value) => {
      return value
    })
    expect(result[Symbol.iterator]()).toBe(result)
    expect([...result]).toEqual([1, 2])
    expect([...result]).toEqual([])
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
    const [first] = mapIterable(source(), (value) => {
      return value
    })
    expect(first).toBe(1)
    expect(isClosed).toBe(true)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapIterable(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        const toText = (value: unknown) => {
          return String(value)
        }
        expectTypeOf(
          mapIterable([1, 2] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(mapIterable(set, toText)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(mapIterable(generator, toText)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(mapIterable('ab', toText)).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        mapIterable(1, String)
        // @ts-expect-error it takes no options
        mapIterable(numbers, String, { concurrency: 2 })
      })
    })
  })
})
