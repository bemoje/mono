import { concatObject } from '../concatObject'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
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
declare const users: User[]

describe(concatObject.name, () => {
  it.todo('examples')
  it.todo('should give a new object of the properties of each, a later key over an earlier one in its place')
  it.todo('should leave the inputs unchanged')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should put keys that look like whole numbers first')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatObject(user, { email: 'ann@example.com' })).toEqualTypeOf<User & { email: string }>()
        expectTypeOf(concatObject(user, { email: 'ann@example.com' }, { admin: true })).toEqualTypeOf<
          User & { email: string } & { admin: boolean }
        >()
        expectTypeOf(concatObject(user, user, user, user)).toEqualTypeOf<User>()
        expectTypeOf(concatObject(user)).toEqualTypeOf<User>()
        expectTypeOf(concatObject(...users)).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatObject({ a: 1 }, { b: 'x' })).toEqualTypeOf<{ a: number } & { b: string }>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        concatObject(user, 1)
        // @ts-expect-error a string is no object
        concatObject('a', user)
      })
    })
  })
})
