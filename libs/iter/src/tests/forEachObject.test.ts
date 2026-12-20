import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachObject } from '../forEachObject'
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
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachObject.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, key, object), in order')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachObject(user, visit)).toEqualTypeOf<void>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachObject(literal, (value) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
        })
        forEachObject({ a: 1 }, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachObject(user, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        forEachObject(1, visit)
        // @ts-expect-error the callback takes the values
        forEachObject(user, visitText)
        // @ts-expect-error it takes no options
        forEachObject(user, visit, { concurrency: 2 })
      })
    })
  })
})
