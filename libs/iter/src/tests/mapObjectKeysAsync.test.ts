import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectKeysAsync } from '../mapObjectKeysAsync'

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
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never
declare const keep: () => boolean

describe(mapObjectKeysAsync.name, () => {
  it.todo('examples')
  it.todo('should give an object of the mapped keys')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should let a later property win over an earlier one of the same new key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectKeysAsync(user, (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Promise<Record<string, string | number>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, async (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Promise<Record<string, string | number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeysAsync(literal, String)).toEqualTypeOf<Promise<Record<string, number | string>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, (): 'id' => {
            return 'id'
          })
        ).toEqualTypeOf<Promise<Record<'id', string | number>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<Record<number, string | number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectKeysAsync(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return key
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeysAsync(user, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<Record<string, string | number>>
        >()
        expectTypeOf(mapObjectKeysAsync(user, String, {})).toEqualTypeOf<
          Promise<Record<string, string | number>>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectKeysAsync(1, String)
        // @ts-expect-error a key is a string, number or symbol
        mapObjectKeysAsync(user, () => {
          return {}
        })
        // @ts-expect-error a mapper gets no stop context
        mapObjectKeysAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        mapObjectKeysAsync(user, String, { concurrency: '2' })
      })
    })
  })
})
