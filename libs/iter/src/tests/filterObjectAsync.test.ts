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
  it.todo('examples')
  it.todo('should give an object of the kept properties')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')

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
