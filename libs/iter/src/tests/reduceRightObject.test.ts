import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceRightObject } from '../reduceRightObject'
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
declare const pick: (accumulator: string | number, value: string | number) => string | number
declare const toText: (text: string, value: string | number) => string
declare const toTextLater: (text: string, value: string | number) => Promise<string>

describe(reduceRightObject.name, () => {
  it.todo('examples')
  it.todo('should reduce from the last property to the first')
  it.todo('should hand the reducer (accumulator, value, key, object)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightObject(user, pick)).toEqualTypeOf<string | number>()
        expectTypeOf(reduceRightObject(user, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightObject(literal, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number | string>()
        expectTypeOf(
          reduceRightObject({ a: 1 }, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightObject(user, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<string | number>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
          return accumulator
        })
        reduceRightObject(
          user,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        reduceRightObject(1, pick)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightObject(user, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightObject(user, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightObject(user, toText, '', { concurrency: 2 })
      })
    })
  })
})
