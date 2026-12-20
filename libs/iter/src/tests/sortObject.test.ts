import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObject } from '../sortObject'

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
declare const compareText: (a: unknown, b: unknown) => string
declare const compareLater: (a: unknown, b: unknown) => Promise<number>

describe(sortObject.name, () => {
  it.todo('examples')
  it.todo('should give an object ordered by its values')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObject(user)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObject(user, (a, b) => {
            return String(a).localeCompare(String(b))
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObject(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObject({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObject(user, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string | number>()
          expectTypeOf(b).toEqualTypeOf<string | number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObject(1)
        // @ts-expect-error the comparator gives a number
        sortObject(user, compareText)
        // @ts-expect-error a comparator is never awaited
        sortObject(user, compareLater)
        // @ts-expect-error it takes no options
        sortObject(user, undefined, { concurrency: 2 })
      })
    })
  })
})
