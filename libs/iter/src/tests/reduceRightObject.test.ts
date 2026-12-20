import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightObject } from '../reduceRightObject'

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
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceRightObject({ ann: 31, bo: 7 }, (sum, age) => {
          return sum + age
        }),
        38,
        'with no first value'
      )
      assert.strictEqual(
        reduceRightObject(
          { ann: 31, bo: 7 },
          (text, age, name) => {
            return `${text}${name}:${age} `
          },
          ''
        ),
        'bo:7 ann:31 ',
        'with a first value'
      )
    }).not.toThrow()
  })
  it('should reduce from the last property to the first', () => {
    const input = { a: 1, b: 2, c: 3 }
    const seen: number[] = []
    const result = reduceRightObject(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, key, object)', () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = reduceRightObject(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 3, 'c', input],
      [3, 2, 'b', input],
      [5, 1, 'a', input],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
  })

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
