import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInObjectAsync } from '../forEachInObjectAsync'
import { it } from 'vitest'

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
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachInObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachInObjectAsync({ name: 'ann', city: 'oslo' }, async (value, key) => {
          seen.push(`${key}=${value}`)
        })
        assert.deepStrictEqual(seen, ['name=ann', 'city=oslo'], 'value, then key')
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, key, object, ctx)', async () => {
    const input = { a: 1, b: 2 }
    const calls: unknown[][] = []
    await forEachInObjectAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      [1, 'a', input, { stop: expect.any(Function) }],
      [2, 'b', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
  })

  it('should hand the options on', async () => {
    await expect(forEachInObjectAsync({ a: 1 }, String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInObjectAsync(user, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInObjectAsync(user, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInObjectAsync(user, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInObjectAsync(user, async (value) => {
            return [value]
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInObjectAsync(literal, (value) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
        })
        forEachInObjectAsync({ a: 1 }, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInObjectAsync(user, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInObjectAsync(user, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachInObjectAsync(user, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachInObjectAsync(user, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        forEachInObjectAsync(1, visit)
        // @ts-expect-error the callback takes the values
        forEachInObjectAsync(user, visitText)
        // @ts-expect-error concurrency is a number
        forEachInObjectAsync(user, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachInObjectAsync(user, visit, { limit: 2 })
      })
    })
  })
})
