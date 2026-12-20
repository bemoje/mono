import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObjectKeysAsync } from '../filterObjectKeysAsync'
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

describe(filterObjectKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterObjectKeysAsync({ a: 1, b: 2, c: 3 }, async (key) => {
            return key !== 'a'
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
    const result = await filterObjectKeysAsync({ a: 1, b: 2, c: 3 }, async (key) => {
      return key !== 'a'
    })
    expect(result).toEqual({ b: 2, c: 3 })
  })
  it('should hand the callback the object', async () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    await filterObjectKeysAsync(container, async (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = await filterObjectKeysAsync(source, async () => {
      return true
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  it('should hand the options on', async () => {
    await expect(filterObjectKeysAsync({ a: 1 }, Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeysAsync(user, (key, value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
        expectTypeOf(
          filterObjectKeysAsync(user, async (key, value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeysAsync(user, (key): key is 'name' => {
            return key === 'name'
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectKeysAsync(literal, keep)).toEqualTypeOf<
          Promise<Partial<{ a: number; b: string }>>
        >()
        expectTypeOf(filterObjectKeysAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<Partial<{ a: number }>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObjectKeysAsync(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeysAsync(user, async (key, value, object, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectKeysAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<Promise<Partial<User>>>()
        expectTypeOf(filterObjectKeysAsync(user, keep, {})).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        filterObjectKeysAsync(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObjectKeysAsync(user, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterObjectKeysAsync(user, keep, { concurrency: '2' })
      })
    })
  })
})
