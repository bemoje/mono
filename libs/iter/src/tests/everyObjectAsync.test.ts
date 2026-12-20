import { describe } from 'vitest'
import { everyObjectAsync } from '../everyObjectAsync'
import { expectTypeOf } from 'vitest'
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
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(everyObjectAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback the object')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyObjectAsync(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyObjectAsync(user, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyObjectAsync(literal, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyObjectAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyObjectAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyObjectAsync(user, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        everyObjectAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyObjectAsync(user, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        everyObjectAsync(user, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyObjectAsync(user, keep, { limit: 2 })
      })
    })
  })
})
