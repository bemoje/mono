import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseObject } from '../reverseObject'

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

describe(reverseObject.name, () => {
  it.todo('examples')
  it.todo('should give an object in the opposite order')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseObject(user)).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseObject(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(reverseObject({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        reverseObject(1)
        // @ts-expect-error it takes no callback
        reverseObject(user, String)
      })
    })
  })
})
