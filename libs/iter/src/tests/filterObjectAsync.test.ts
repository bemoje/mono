import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObjectAsync } from '../filterObjectAsync'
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
declare const keep: () => boolean

describe(filterObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterObjectAsync({ a: 1, b: 2, c: 3 }, async (value) => {
            return value > 1
          }),
          {
            b: 2,
            c: 3,
          }
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an object of the kept properties', async () => {
    const result = await filterObjectAsync({ a: 1, b: 2, c: 3 }, async (value) => {
      return value > 1
    })
    expect(result).toEqual({ b: 2, c: 3 })
  })
  it('should hand the callback the object', async () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    await filterObjectAsync(container, async (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = await filterObjectAsync(source, async () => {
      return true
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  it('should hand the options on', async () => {
    await expect(filterObjectAsync({ a: 1 }, Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectAsync(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
        expectTypeOf(
          filterObjectAsync(user, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectAsync(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectAsync(literal, keep)).toEqualTypeOf<Promise<Partial<{ a: number; b: string }>>>()
        expectTypeOf(filterObjectAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<Partial<{ a: number }>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectAsync(user, async (value, key, object, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<Promise<Partial<User>>>()
        expectTypeOf(filterObjectAsync(user, keep, {})).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        filterObjectAsync(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObjectAsync(user, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterObjectAsync(user, keep, { concurrency: '2' })
      })
    })
  })
})
