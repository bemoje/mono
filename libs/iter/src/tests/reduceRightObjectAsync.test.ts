import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceRightObjectAsync } from '../reduceRightObjectAsync'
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

describe(reduceRightObjectAsync.name, () => {
  it.todo('examples')
  it.todo('should reduce from the last property to the first')
  it.todo('should hand the reducer (accumulator, value, key, object, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightObjectAsync(user, pick)).toEqualTypeOf<Promise<string | number>>()
        expectTypeOf(reduceRightObjectAsync(user, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceRightObjectAsync(user, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceRightObjectAsync(user, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<string | number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightObjectAsync(literal, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number | string>>()
        expectTypeOf(
          reduceRightObjectAsync({ a: 1 }, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightObjectAsync(user, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<string | number>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
          return accumulator
        })
        reduceRightObjectAsync(
          user,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightObjectAsync(user, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<string | number>>()
        expectTypeOf(
          reduceRightObjectAsync(
            user,
            (accumulator, value, key, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        reduceRightObjectAsync(1, pick)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightObjectAsync(user, toText)
        // @ts-expect-error it takes no options
        reduceRightObjectAsync(user, toText, '', { concurrency: 2 })
      })
    })
  })
})
