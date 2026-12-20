import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachAsyncIterable } from '../forEachAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const visit: () => void
declare const visitText: (value: string) => void

const flush = () => {
  return new Promise<void>((done) => {
    setImmediate(done)
  })
}
describe(forEachAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* letters() {
          yield 'a'
          yield 'b'
        }
        const seen: string[] = []
        await forEachAsyncIterable(letters(), async (letter, index) => {
          seen.push(`${index}${letter}`)
        })
        assert.deepStrictEqual(seen, ['0a', '1b'], 'value and index')
      })()
    ).resolves.toBeUndefined()
  })
  it('should run the callback for each value, in order', async () => {
    const seen: number[] = []
    await forEachAsyncIterable(
      (async function* () {
        yield 3
        yield 1
        yield 2
      })(),
      (value) => {
        seen.push(value)
      }
    )
    expect(seen).toEqual([3, 1, 2])
  })
  it('should hand the callback (value, index, ctx)', async () => {
    const calls: unknown[][] = []
    await forEachAsyncIterable(
      (async function* () {
        yield 'a'
        yield 'b'
      })(),
      (...args) => {
        calls.push(args)
      }
    )
    expect(calls).toEqual([
      ['a', 0, { stop: expect.any(Function) }],
      ['b', 1, { stop: expect.any(Function) }],
    ])
    expect(calls[0]?.[2]).toBe(calls[1]?.[2])
  })
  it('should await each callback before the next value is read', async () => {
    const events: string[] = []
    const gate = Promise.withResolvers<void>()
    const run = forEachAsyncIterable(
      (async function* () {
        for (const value of [0, 1]) {
          events.push(`read ${value}`)
          yield value
        }
      })(),
      async (value) => {
        events.push(`start ${value}`)
        if (value === 0) {
          await gate.promise
        }
        events.push(`end ${value}`)
      }
    )
    await flush()
    expect(events).toEqual(['read 0', 'start 0'])
    gate.resolve()
    await run
    expect(events).toEqual(['read 0', 'start 0', 'end 0', 'read 1', 'start 1', 'end 1'])
  })
  it('should handle an empty input', async () => {
    const seen: unknown[] = []
    await forEachAsyncIterable((async function* () {})(), (value) => {
      seen.push(value)
    })
    expect(seen).toEqual([])
  })
  it('should start no callback after stop, and read the input no further', async () => {
    const read: number[] = []
    let isClosed = false
    const started: number[] = []
    await forEachAsyncIterable(
      (async function* () {
        try {
          for (const value of [1, 2, 3]) {
            read.push(value)
            yield value
          }
        } finally {
          isClosed = true
        }
      })(),
      async (value, _index, ctx) => {
        started.push(value)
        await Promise.resolve()
        ctx.stop()
      }
    )
    expect(started).toEqual([1])
    expect(read).toEqual([1])
    expect(isClosed).toBe(true)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsyncIterable(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachAsyncIterable(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachAsyncIterable(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachAsyncIterable(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachAsyncIterable(asyncIterable, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachAsyncIterable(numbers, (value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        forEachAsyncIterable([1], visit)
        // @ts-expect-error the callback takes the values
        forEachAsyncIterable(numbers, visitText)
        // @ts-expect-error it takes no options
        forEachAsyncIterable(numbers, visit, { concurrency: 2 })
      })
    })
  })
})
