import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceObjectAsync } from '../reduceObjectAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
declare const user: User
declare const literal: { a: number; b: string }
declare const pick: (accumulator: string | number, value: string | number) => string | number
declare const toText: (text: string, value: string | number) => string
declare const toTextLater: (text: string, value: string | number) => Promise<string>

describe(reduceObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceObjectAsync({ ann: 31, bo: 7 }, async (sum, age) => {
            return sum + age
          }),
          38,
          'with no first value'
        )
        assert.strictEqual(
          await reduceObjectAsync(
            { ann: 31, bo: 7 },
            async (text, age, name) => {
              return `${text}${name}:${age} `
            },
            ''
          ),
          'ann:31 bo:7 ',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the reducer (accumulator, value, key, object, ctx)', async () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = await reduceObjectAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 'a', input, { stop: expect.any(Function) }],
      [1, 2, 'b', input, { stop: expect.any(Function) }],
      [3, 3, 'c', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
    expect(calls[0]?.[4]).toBe(calls[1]?.[4])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceObjectAsync(user, pick)).toEqualTypeOf<Promise<string | number>>()
        expectTypeOf(reduceObjectAsync(user, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceObjectAsync(user, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceObjectAsync(user, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<string | number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceObjectAsync(literal, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number | string>>()
        expectTypeOf(
          reduceObjectAsync({ a: 1 }, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceObjectAsync(user, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<string | number>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
          return accumulator
        })
        reduceObjectAsync(
          user,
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
          reduceObjectAsync(user, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<string | number>>()
        expectTypeOf(
          reduceObjectAsync(
            user,
            (accumulator, value, key, container, ctx) => {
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
        // @ts-expect-error a number is no object
        reduceObjectAsync(1, pick)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceObjectAsync(user, toText)
        // @ts-expect-error it takes no options
        reduceObjectAsync(user, toText, '', { concurrency: 2 })
      })
    })
  })
})
