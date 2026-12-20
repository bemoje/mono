import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachObjectAsync } from '../forEachObjectAsync'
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

describe(forEachObjectAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, key, object, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachObjectAsync(user, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachObjectAsync(user, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachObjectAsync(user, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachObjectAsync(user, async (value) => {
            return [value]
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachObjectAsync(literal, (value) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
        })
        forEachObjectAsync({ a: 1 }, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachObjectAsync(user, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachObjectAsync(user, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachObjectAsync(user, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachObjectAsync(user, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        forEachObjectAsync(1, visit)
        // @ts-expect-error the callback takes the values
        forEachObjectAsync(user, visitText)
        // @ts-expect-error concurrency is a number
        forEachObjectAsync(user, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachObjectAsync(user, visit, { limit: 2 })
      })
    })
  })
})
