import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceArrayAsync } from './reduceArrayAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceArrayAsync([1, 2, 3], async (sum, value) => {
            return sum + value
          }),
          6,
          'with no first value'
        )
        assert.strictEqual(
          await reduceArrayAsync(
            [1, 2, 3],
            async (text, value) => {
              return `${text}${value}`
            },
            ''
          ),
          '123',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the reducer (accumulator, value, index, array, ctx)', async () => {
    const input = [1, 2, 3]
    const calls: unknown[][] = []
    const result = await reduceArrayAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 0, input, { stop: expect.any(Function) }],
      [1, 2, 1, input, { stop: expect.any(Function) }],
      [3, 3, 2, input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
    expect(calls[0]?.[4]).toBe(calls[1]?.[4])
  })
  it('should hand the second value index 1 with no first value', async () => {
    const input = [1, 2, 3]
    const calls: unknown[][] = []
    const result = await reduceArrayAsync(input, (...args) => {
      calls.push(args)
      return args[0] + args[1]
    })
    expect(result).toBe(6)
    expect(calls).toEqual([
      [1, 2, 1, input, { stop: expect.any(Function) }],
      [3, 3, 2, input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
  })

  describe('a sparse array', () => {
    // holes at 0, 2 and 4
    const sparse: number[] = []
    sparse[1] = 10
    sparse[3] = 30
    sparse.length = 5

    it('should call no reducer for a hole, handing each element its own index', async () => {
      const indexes: number[] = []
      const sum = await reduceArrayAsync(
        sparse,
        (accumulator, value, index) => {
          indexes.push(index)
          return accumulator + value
        },
        0
      )
      expect(sum).toBe(40)
      expect(indexes).toEqual([1, 3])
    })
    it('should start from the first element there with no first value', async () => {
      const calls: unknown[][] = []
      const sum = await reduceArrayAsync(sparse, (accumulator, value, index) => {
        calls.push([accumulator, value, index])
        return accumulator + value
      })
      expect(sum).toBe(40)
      expect(calls).toEqual([[10, 30, 3]])
    })
    it('should reject with a TypeError on only holes with no first value', async () => {
      const holes: number[] = []
      holes.length = 2
      const add = (accumulator: number, value: number) => {
        return accumulator + value
      }
      await expect(reduceArrayAsync(holes, add)).rejects.toThrow(TypeError)
      expect(await reduceArrayAsync(holes, add, 0)).toBe(0)
    })
  })
  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceArrayAsync(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceArrayAsync(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceArrayAsync(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceArrayAsync(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceArrayAsync(readonlyNumbers, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceArrayAsync([1, 2, 3] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<1 | 2 | 3>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceArrayAsync(numbers, (accumulator, value, index, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<readonly number[]>()
          return accumulator
        })
        reduceArrayAsync(
          numbers,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceArrayAsync(numbers, (accumulator, value, index, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceArrayAsync(
            numbers,
            (accumulator, value, index, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        reduceArrayAsync(new Set([1]), add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceArrayAsync(numbers, toText)
        // @ts-expect-error it takes no options
        reduceArrayAsync(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
