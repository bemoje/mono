import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortIterableByAsync } from '../sortIterableByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => number

describe(sortIterableByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await sortIterableByAsync(new Set(['ccc', 'a', 'bb']), async (word) => {
            return word.length
          }),
          ['a', 'bb', 'ccc'],
          'by an awaited rank'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an array ordered by what the selector gives, awaited', async () => {
    function* numbers() {
      yield 3
      yield 1
      yield 2
    }
    expect(
      await sortIterableByAsync(numbers(), async (value) => {
        return -value
      })
    ).toEqual([3, 2, 1])
  })
  it('should hand the callback (value, index)', async () => {
    const calls: unknown[][] = []
    await sortIterableByAsync(new Set(['a', 'b']), (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should hand the options on', async () => {
    await expect(
      sortIterableByAsync(
        [1],
        (value) => {
          return value
        },
        { concurrency: 0 }
      )
    ).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableByAsync(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortIterableByAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortIterableByAsync(numbers, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortIterableByAsync(numbers, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableByAsync([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<(2 | 1)[]>>()
        expectTypeOf(sortIterableByAsync(set, toNumber)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortIterableByAsync(generator, toNumber)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortIterableByAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortIterableByAsync(numbers, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortIterableByAsync(numbers, toNumber, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        sortIterableByAsync(1, toNumber)
        // @ts-expect-error a boolean is no rank
        sortIterableByAsync(numbers, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortIterableByAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        sortIterableByAsync(numbers, toNumber, { concurrency: '2' })
      })
    })
  })
})
