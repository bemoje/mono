import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObject } from '../filterObject'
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
declare const optional: { a?: number; b: string; c: number | undefined }
declare const keep: () => boolean

describe(filterObject.name, () => {
  it.todo('examples')
  it.todo('should give an object of the kept properties')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObject(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<{ name?: string; age?: never }>()
        expectTypeOf(
          filterObject(optional, (value) => {
            return value !== undefined
          })
        ).toEqualTypeOf<{ a?: number; b?: string; c?: number }>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObject(literal, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filterObject({ a: 1 }, keep)).toEqualTypeOf<Partial<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObject(user, (value, key, object) => {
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
        filterObject(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObject(user, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterObject(user, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
