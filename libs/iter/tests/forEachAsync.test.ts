import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachAsync } from '../src/forEachAsync'
import { forEachInIterableAsync } from '../src/core/forEachInIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
class Ages extends Map<string, number> {}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const mixed: (number | string)[]
declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const keep: () => boolean
declare const note: () => void
declare const noteLater: () => Promise<void>

function* generate() {
  yield 1
}

describe(forEachAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: unknown[] = []
        await forEachAsync([1, 2], async (value) => {
          seen.push(value)
        })
        await forEachAsync(new Map([['a', 3]]), async (value) => {
          seen.push(value)
        })
        await forEachAsync(new Set([4]), async (value) => {
          seen.push(value)
        })
        await forEachAsync({ a: 5 }, async (value) => {
          seen.push(value)
        })
        assert.deepStrictEqual(seen, [1, 2, 3, 4, 5], 'an array, a Map, a Set and a plain object')
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve()
    }
    const stop = { stop: expect.any(Function) }

    const array = [1, 2]
    expect(await forEachAsync(array, record)).toBeUndefined()
    expect(array).toEqual([1, 2])
    expect(calls).toEqual([
      [1, 0, array, stop],
      [2, 1, array, stop],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(await forEachAsync(map, record)).toBeUndefined()
    expect([...map]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect(calls).toEqual([
      [1, 'a', map, stop],
      [2, 'b', map, stop],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(await forEachAsync(set, record)).toBeUndefined()
    expect([...set]).toEqual([1, 2])
    expect(calls).toEqual([
      [1, 1, set, stop],
      [2, 2, set, stop],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(await forEachAsync(object, record)).toBeUndefined()
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      [1, 'a', object, stop],
      [2, 'b', object, stop],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(forEachAsync([1], ok, options)).rejects.toThrow(RangeError)
    await expect(forEachAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(forEachAsync(new Set([1]), ok, options)).rejects.toThrow(RangeError)
    await expect(forEachAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  it('should call for what an array holds at the call, not for what the callback adds', async () => {
    for (const options of [undefined, { concurrency: 1 }]) {
      const array = [1, 2]
      const seen: number[] = []
      await forEachAsync(
        array,
        async (value) => {
          seen.push(value)
          if (array.length < 10) {
            array.push(3)
          }
        },
        options
      )
      expect(seen).toEqual([1, 2])
    }
  })

  it('should call for what a Map, a Set and an object hold at the call, not for what the callback adds', async () => {
    const map = new Map([['a', 1]])
    const set = new Set([1])
    const object: Record<string, number> = { a: 1 }
    const add = [
      (key: number) => {
        map.set(`${key}`, key)
      },
      (key: number) => {
        set.add(key)
      },
      (key: number) => {
        object[key] = key
      },
    ]
    for (const [index, collection] of [map, set, object].entries()) {
      let calls = 0
      const addOne = async () => {
        calls++
        if (calls < 10) {
          add[index]?.(calls + 1)
        }
      }
      await forEachAsync(collection as Map<string, number>, addOne, { concurrency: 1 })
      expect(calls).toBe(1)
    }
  })

  it('should read an iterable no further once a callback stops it, and close it', async () => {
    const seen = { read: 0, started: 0, isClosed: false }
    function* endless() {
      try {
        for (;;) {
          yield seen.read++
        }
      } finally {
        seen.isClosed = true
      }
    }
    await forEachAsync.iterable(
      endless(),
      async (value, _index, ctx) => {
        seen.started++
        await Promise.resolve()
        if (value === 2) {
          ctx.stop()
        }
      },
      { concurrency: 1 }
    )
    expect(seen).toEqual({ read: 3, started: 3, isClosed: true })
  })

  it('should take Infinity as no limit, and stop nothing after an await then', async () => {
    const seen: number[] = []
    await forEachAsync(
      [1, 2, 3],
      async (value, _index, _array, ctx) => {
        await Promise.resolve()
        ctx.stop()
        seen.push(value)
      },
      { concurrency: Number.POSITIVE_INFINITY }
    )
    expect(seen).toEqual([1, 2, 3])
  })

  it('should carry its form for other iterables', () => {
    expect(forEachAsync.iterable).toBe(forEachInIterableAsync)
  })

  it('should take a number key as its string, with its value', async () => {
    const calls: ['1' | '2', string][] = []
    await forEachAsync({ 1: 'one', 2: 'two' }, (value, key) => {
      calls.push([key, value])
    })
    expect(calls).toEqual([
      ['1', 'one'],
      ['2', 'two'],
    ])
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsync(numbers, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(readonlyNumbers, noteLater)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync([1, 2, 3] as const, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(map, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(readonlyMap, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(ages, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(set, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(readonlySet, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(record, note)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(user, note)).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsync(numbers, note, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(map, note, {})).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(set, note, { concurrency: 1 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachAsync(record, note, { concurrency: 1 })).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void forEachAsync(mixed, (value, index, array, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
        })
        void forEachAsync(map, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
        })
        void forEachAsync(set, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
        })
        void forEachAsync(record, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsync(anything, note)).toEqualTypeOf<Promise<void>>()
        void forEachAsync(anything, (value, key) => {
          expectTypeOf(value).toBeAny()
          expectTypeOf(key).toBeAny()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void forEachAsync(iterable, note)
        // @ts-expect-error a generator has its own function
        void forEachAsync(generate(), note)
        // @ts-expect-error a Promise is to be awaited first
        void forEachAsync(later, note)
        // @ts-expect-error an AsyncIterable is no plain object
        void forEachAsync(stream, note)
        // @ts-expect-error a string has its own function
        void forEachAsync('ab', note)
        // @ts-expect-error a typed array has its own function
        void forEachAsync(new Uint8Array(2), note)
        // @ts-expect-error concurrency is a number
        void forEachAsync(numbers, note, { concurrency: '2' })
        // @ts-expect-error no such option
        void forEachAsync(numbers, note, { limit: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsync.iterable).toEqualTypeOf<typeof forEachInIterableAsync>()
      })
    })
  })
})
