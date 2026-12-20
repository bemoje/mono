import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectByAsync } from '../sortObjectByAsync'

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
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortObjectByAsync.name, () => {
  it.todo('examples')
  it.todo('should give an object ordered by what the selector gives, awaited')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(user, String)).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value, key) => {
            return key
          })
        ).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value) => {
            return BigInt(String(value).length)
          })
        ).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(literal, toNumber)).toEqualTypeOf<Promise<{ a: number; b: string }>>()
        expectTypeOf(sortObjectByAsync({ a: 1 }, toNumber)).toEqualTypeOf<Promise<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectByAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(user, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<User>>()
        expectTypeOf(sortObjectByAsync(user, toNumber, {})).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectByAsync(1, toNumber)
        // @ts-expect-error a boolean is no rank
        sortObjectByAsync(user, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortObjectByAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        sortObjectByAsync(user, toNumber, { concurrency: '2' })
      })
    })
  })
})
