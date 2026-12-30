import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceWithAsync } from '../../src/internal/reduceWithAsync'

const flush = () => {
  return new Promise<void>((done) => {
    setImmediate(done)
  })
}

describe(reduceWithAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const entries: [string, number][] = [
          ['a', 1],
          ['b', 2],
        ]
        assert.strictEqual(
          await reduceWithAsync<string, number, number>(
            entries,
            async (sum, value) => {
              return sum + value
            },
            [10]
          ),
          13,
          'from a first value'
        )
        assert.strictEqual(
          await reduceWithAsync<string, number, number>(
            entries,
            (sum, value) => {
              return sum + value
            },
            []
          ),
          3,
          'from the first value of the input'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should reduce from the first value given, handing the reducer (accumulator, value, key, ctx)', async () => {
    const calls: unknown[][] = []
    const result = await reduceWithAsync<string, number, number>(
      [
        ['a', 1],
        ['b', 2],
      ],
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      [10]
    )
    expect(result).toBe(13)
    expect(calls).toEqual([
      [10, 1, 'a', { stop: expect.any(Function) }],
      [11, 2, 'b', { stop: expect.any(Function) }],
    ])
    expect(calls[0]?.[3]).toBe(calls[1]?.[3])
  })

  it('should reduce from the first value of the input when none is given, starting at the second', async () => {
    const calls: unknown[][] = []
    const result = await reduceWithAsync<string, number, number>(
      [
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ],
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      []
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [1, 2, 'b', { stop: expect.any(Function) }],
      [3, 3, 'c', { stop: expect.any(Function) }],
    ])
  })

  it('should take undefined as a first value', async () => {
    const calls: unknown[][] = []
    const result = await reduceWithAsync<string, number, number | undefined>(
      [
        ['a', 1],
        ['b', 2],
      ],
      (...args) => {
        calls.push(args)
        return (args[0] ?? 0) + args[1]
      },
      [undefined]
    )
    expect(result).toBe(3)
    expect(
      calls.map((call) => {
        return call.slice(0, 3)
      })
    ).toEqual([
      [undefined, 1, 'a'],
      [1, 2, 'b'],
    ])
  })

  it('should give the first value on an input of one and none given', async () => {
    const calls: unknown[][] = []
    const result = await reduceWithAsync<string, number, number>(
      [['a', 7]],
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      []
    )
    expect(result).toBe(7)
    expect(calls).toEqual([])
  })

  it('should give undefined on an empty input with undefined as the first value', async () => {
    const result = await reduceWithAsync<string, number, number | undefined>(
      [],
      () => {
        return 1
      },
      [undefined]
    )
    expect(result).toBeUndefined()
  })

  it('should reject with a TypeError on an empty input with no first value.', async () => {
    await expect(
      reduceWithAsync<string, number, number>(
        [],
        (sum: number, value: number) => {
          return sum + value
        },
        []
      )
    ).rejects.toThrow(TypeError)
    await expect(
      reduceWithAsync<string, number, number>(
        [],
        (sum: number, value: number) => {
          return sum + value
        },
        [5]
      )
    ).resolves.toBe(5)
  })

  it('should await each reducer before the next starts', async () => {
    const gates = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    const accumulators: unknown[] = []
    const run = reduceWithAsync<number, string, string>(
      [
        [0, 'a'],
        [1, 'b'],
      ],
      async (accumulator: string, value: string, key: number) => {
        accumulators.push(accumulator)
        await gates[key]?.promise
        return accumulator + value
      },
      ['>']
    )
    await flush()
    expect(accumulators).toEqual(['>'])
    gates[0]?.resolve()
    await flush()
    expect(accumulators).toEqual(['>', '>a'])
    gates[1]?.resolve()
    expect(await run).toBe('>ab')
  })

  it('should take a reducer that gives a value or a promise', async () => {
    const result = await reduceWithAsync<number, number, number>(
      [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      (accumulator: number, value: number, key: number) => {
        return key === 1 ? Promise.resolve(accumulator + value) : accumulator + value
      },
      [0]
    )
    expect(result).toBe(6)
  })

  it('should read an AsyncIterable and an Iterable', async () => {
    const sum = (accumulator: number, value: number) => {
      return accumulator + value
    }
    const pairs = async function* () {
      yield [0, 1] as const
      yield [1, 2] as const
    }
    expect(await reduceWithAsync<number, number, number>(pairs(), sum, [])).toBe(3)
    expect(
      await reduceWithAsync<number, number, number>(
        new Map([
          [0, 1],
          [1, 2],
        ]),
        sum,
        []
      )
    ).toBe(3)
  })

  it('should start no reducer after stop, and give what the last one gave', async () => {
    const seen: number[] = []
    const result = await reduceWithAsync<number, number, number>(
      [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      (accumulator: number, value: number, _key: number, ctx) => {
        seen.push(value)
        if (value === 2) {
          ctx.stop()
        }
        return accumulator + value
      },
      [0]
    )
    expect(seen).toEqual([1, 2])
    expect(result).toBe(3)
  })

  it('should read the input no further after stop', async () => {
    const read: number[] = []
    let isClosed = false
    const result = await reduceWithAsync<number, number, number>(
      (async function* () {
        try {
          for (const value of [1, 2, 3]) {
            read.push(value)
            yield [value, value] as const
          }
        } finally {
          isClosed = true
        }
      })(),
      (accumulator: number, value: number, _key: number, ctx) => {
        ctx.stop()
        return accumulator + value
      },
      [0]
    )
    expect(result).toBe(1)
    expect(read).toEqual([1])
    expect(isClosed).toBe(true)
  })

  it('should hand the reducer the types of the pairs, and give a promise of that of the accumulator', async () => {
    const entries: [string, number][] = [['a', 1]]
    const result = reduceWithAsync(
      entries,
      async (text: string, value, key, ctx) => {
        expectTypeOf(value).toEqualTypeOf<number>()
        expectTypeOf(key).toEqualTypeOf<string>()
        expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
        return `${text}${key}${value}`
      },
      ['=']
    )
    expectTypeOf(result).toEqualTypeOf<Promise<string>>()
    expect(await result).toBe('=a1')
  })
})
