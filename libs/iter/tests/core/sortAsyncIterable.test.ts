import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterable } from '../../src/core/sortAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const texts: AsyncIterable<string | undefined>
declare const objects: AsyncIterable<{ x: number }>
declare const compare: () => number
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* numbers() {
          yield 3
          yield 1
          yield 2
        }
        async function* letters() {
          yield* ['b', 'a']
        }
        assert.deepStrictEqual(await sortAsyncIterable(letters()), ['a', 'b'], 'ascending')
        assert.deepStrictEqual(
          await sortAsyncIterable(numbers(), (a, b) => {
            return b - a
          }),
          [3, 2, 1],
          'by a comparator'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should read all of it and give an array in the order of the comparator', async () => {
    async function* numbers() {
      yield 3
      yield 1
      yield 2
    }
    expect(
      await sortAsyncIterable(numbers(), (a, b) => {
        return b - a
      })
    ).toEqual([3, 2, 1])
    async function* letters() {
      yield* ['b', undefined, 'a']
    }
    expect(await sortAsyncIterable(letters())).toEqual(['a', 'b', undefined])
  })
  it('should handle an empty input', async () => {
    async function* none() {}
    expect(await sortAsyncIterable(none())).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterable(texts)).toEqualTypeOf<Promise<(string | undefined)[]>>()
        expectTypeOf(
          sortAsyncIterable(generator, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterable(iterable, compare)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortAsyncIterable(generator, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        sortAsyncIterable(['a'])
        // @ts-expect-error numbers need a comparator
        sortAsyncIterable(generator)
        // @ts-expect-error objects need a comparator
        sortAsyncIterable(objects)
        // @ts-expect-error the comparator gives a number
        sortAsyncIterable(generator, compareText)
        // @ts-expect-error a comparator is never awaited
        sortAsyncIterable(generator, compareLater)
        // @ts-expect-error it takes no options
        sortAsyncIterable(generator, compare, { concurrency: 2 })
      })
    })
  })
})
