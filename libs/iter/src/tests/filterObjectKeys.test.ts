import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObjectKeys } from '../filterObjectKeys'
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

describe(filterObjectKeys.name, () => {
  it.todo('examples')
  it.todo('should give an object of the kept properties')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeys(user, (key, value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeys(user, (key): key is 'name' => {
            return key === 'name'
          })
        ).toEqualTypeOf<Pick<User, 'name'>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectKeys(literal, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filterObjectKeys({ a: 1 }, keep)).toEqualTypeOf<Partial<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObjectKeys(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        filterObjectKeys(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObjectKeys(user, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterObjectKeys(user, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterObjectKeys(user, keep, { concurrency: 2 })
      })
    })
  })
})
