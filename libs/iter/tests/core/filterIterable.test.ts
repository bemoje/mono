import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterIterable } from '../../src/core/filterIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean

describe(filterIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...filterIterable(new Set([1, 2, 3, 4]), (value) => {
            return value % 2 === 0
          }),
        ],
        [2, 4],
        'even'
      )
    }).not.toThrow()
  })
  it('should keep the values the predicate holds for, in order', () => {
    expect([
      ...filterIterable([3, 1, 2, 4], (value) => {
        return value > 1
      }),
    ]).toEqual([3, 2, 4])
  })
  it('should hand the callback (value, index)', () => {
    const seen: [string, number][] = []
    const result = [
      ...filterIterable(['a', 'b', 'c'], (value, index) => {
        seen.push([value, index])
        return index !== 1
      }),
    ]
    expect(seen).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ])
    expect(result).toEqual(['a', 'c'])
  })
  it('should handle an empty input', () => {
    expect([
      ...filterIterable([], () => {
        return true
      }),
    ]).toEqual([])
  })
  it('should read its input only as it is asked', () => {
    const pulled: number[] = []
    function* source() {
      for (const value of [1, 2, 3, 4]) {
        pulled.push(value)
        yield value
      }
    }
    const result = filterIterable(source(), (value) => {
      return value % 2 === 0
    })
    expect(pulled).toEqual([])
    expect(result.next().value).toBe(2)
    expect(pulled).toEqual([1, 2])
  })
  it('should be its own iterator', () => {
    const result = filterIterable([1, 2], () => {
      return true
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
    const [first] = filterIterable(source(), () => {
      return true
    })
    expect(first).toBe(1)
    expect(isClosed).toBe(true)
  })

  it('should give an iterator that takes the native helpers', () => {
    const result = filterIterable([0, 2, 3], Boolean)
    expect(result.toArray()).toEqual([2, 3])
    expectTypeOf(result).toEqualTypeOf<IteratorObject<number, undefined>>()
    expectTypeOf(result.take(1).toArray()).toEqualTypeOf<number[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<IteratorObject<number | string, undefined>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<IteratorObject<number, undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable([1, 2] as const, () => {
            return true
          })
        ).toEqualTypeOf<IteratorObject<1 | 2, undefined>>()
        expectTypeOf(
          filterIterable(set, () => {
            return true
          })
        ).toEqualTypeOf<IteratorObject<number, undefined>>()
        expectTypeOf(
          filterIterable(generator, () => {
            return true
          })
        ).toEqualTypeOf<IteratorObject<number, undefined>>()
        expectTypeOf(
          filterIterable('ab', () => {
            return true
          })
        ).toEqualTypeOf<IteratorObject<string, undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        filterIterable(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterIterable(mixed, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterIterable(mixed, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
