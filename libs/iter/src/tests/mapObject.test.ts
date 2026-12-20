import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObject } from '../mapObject'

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

describe(mapObject.name, () => {
  it.todo('examples')
  it.todo('should give an object of the mapped values')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObject(user, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Record<'name' | 'age', string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObject(literal, String)).toEqualTypeOf<Record<'a' | 'b', string>>()
        expectTypeOf(mapObject({ a: 1 }, String)).toEqualTypeOf<Record<'a', string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObject(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObject(1, String)

        // @ts-expect-error it takes no options
        mapObject(user, String, { concurrency: 2 })
      })
    })
  })
})
