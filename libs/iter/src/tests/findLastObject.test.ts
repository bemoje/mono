import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastObject } from '../findLastObject'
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
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findLastObject.name, () => {
  it.todo('examples')
  it.todo('should hand the callback the object')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<string | number | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastObject(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastObject(literal, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findLastObject({ a: 1 }, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastObject(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        findLastObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findLastObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastObject(user, givePromise)
        // @ts-expect-error it takes no options
        findLastObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
