import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectBy } from '../sortObjectBy'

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
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortObjectBy.name, () => {
  it.todo('examples')
  it.todo('should give an object ordered by what the selector gives')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectBy(user, String)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value, key) => {
            return key
          })
        ).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value) => {
            return BigInt(String(value).length)
          })
        ).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectBy(literal, toNumber)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObjectBy({ a: 1 }, toNumber)).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectBy(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectBy(1, toNumber)
        // @ts-expect-error a boolean is no rank
        sortObjectBy(user, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortObjectBy(user, toLater)
        // @ts-expect-error it takes no options
        sortObjectBy(user, toNumber, { concurrency: 2 })
      })
    })
  })
})
