import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfObject } from '../keyOfObject'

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

describe(keyOfObject.name, () => {
  it.todo('examples')
  it.todo('should give the first own string key of the value')
  it.todo('should find an own __proto__ key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfObject(user, 'ann')).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfObject(literal, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(keyOfObject({ a: 1 }, 1)).toEqualTypeOf<'a' | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        keyOfObject(1, 1)
        // @ts-expect-error the value is of the type of the values
        keyOfObject(user, true)
      })
    })
  })
})
