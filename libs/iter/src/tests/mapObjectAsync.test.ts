import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectAsync } from '../mapObjectAsync'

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

describe(mapObjectAsync.name, () => {
  it.todo('examples')
  it.todo('should give an object of the mapped values')
  it.todo('should hand the callback the object')
  it.todo('should keep an own __proto__ key as an own key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectAsync(user, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
        expectTypeOf(
          mapObjectAsync(user, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectAsync(literal, String)).toEqualTypeOf<Promise<Record<'a' | 'b', string>>>()
        expectTypeOf(mapObjectAsync({ a: 1 }, String)).toEqualTypeOf<Promise<Record<'a', string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectAsync(user, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<Record<'name' | 'age', string>>
        >()
        expectTypeOf(mapObjectAsync(user, String, {})).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectAsync(1, String)
        // @ts-expect-error a mapper gets no stop context
        mapObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        mapObjectAsync(user, String, { concurrency: '2' })
      })
    })
  })
})
