import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInAsyncIterable } from '../../src/core/forEachInAsyncIterable'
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
describe(forEachInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* letters() {
          yield 'a'
          yield 'b'
        }
        const seen: string[] = []
        await forEachInAsyncIterable(letters(), async (letter, index) => {
          seen.push(`${index}${letter}`)
        })
        assert.deepStrictEqual(seen, ['0a', '1b'], 'value and index')
      })()
    ).resolves.toBeUndefined()
  })
  it('should run the callback for each value, in order', async () => {
    const seen: number[] = []
    await forEachInAsyncIterable(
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
    await forEachInAsyncIterable(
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
    const run = forEachInAsyncIterable(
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
    await forEachInAsyncIterable((async function* () {})(), (value) => {
      seen.push(value)
    })
    expect(seen).toEqual([])
  })
  it('should start no callback after stop, and read the input no further', async () => {
    const read: number[] = []
    let isClosed = false
    const started: number[] = []
    await forEachInAsyncIterable(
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
        expectTypeOf(forEachInAsyncIterable(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInAsyncIterable(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInAsyncIterable(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInAsyncIterable(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInAsyncIterable(asyncIterable, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInAsyncIterable(numbers, (value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        forEachInAsyncIterable([1], visit)
        // @ts-expect-error the callback takes the values
        forEachInAsyncIterable(numbers, visitText)
        // @ts-expect-error it takes no options
        forEachInAsyncIterable(numbers, visit, { concurrency: 2 })
      })
    })
  })
})
