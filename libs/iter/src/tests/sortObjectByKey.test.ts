import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectByKey } from '../sortObjectByKey'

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
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortObjectByKey.name, () => {
  it.todo('examples')
  it.todo('should give an object ordered by its keys')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByKey(user)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectByKey(user, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByKey(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObjectByKey({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectByKey(user, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(b).toEqualTypeOf<'name' | 'age'>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectByKey(1)
        // @ts-expect-error the comparator gives a number
        sortObjectByKey(user, compareText)
        // @ts-expect-error a comparator is never awaited
        sortObjectByKey(user, compareLater)
        // @ts-expect-error it takes no options
        sortObjectByKey(user, undefined, { concurrency: 2 })
      })
    })
  })
})
