import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectKeys } from '../mapObjectKeys'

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

describe(mapObjectKeys.name, () => {
  it.todo('examples')
  it.todo('should give an object of the mapped keys')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should let a later property win over an earlier one of the same new key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectKeys(user, (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Record<string, string | number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeys(literal, String)).toEqualTypeOf<Record<string, number | string>>()
        expectTypeOf(
          mapObjectKeys(user, (): 'id' => {
            return 'id'
          })
        ).toEqualTypeOf<Record<'id', string | number>>()
        expectTypeOf(
          mapObjectKeys(user, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Record<number, string | number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectKeys(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return key
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectKeys(1, String)
        // @ts-expect-error a key is a string, number or symbol
        mapObjectKeys(user, () => {
          return {}
        })

        // @ts-expect-error it takes no options
        mapObjectKeys(user, String, { concurrency: 2 })
      })
    })
  })
})
