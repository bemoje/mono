import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceWith } from '../../src/internal/reduceWith'

describe(reduceWith.name, () => {
  it('examples', () => {
    expect(() => {
      const entries: [string, number][] = [
        ['a', 1],
        ['b', 2],
      ]
      assert.strictEqual(
        reduceWith<string, number, number>(
          entries,
          (sum, value) => {
            return sum + value
          },
          [10]
        ),
        13,
        'from a first value'
      )
      assert.strictEqual(
        reduceWith<string, number, number>(
          entries,
          (sum, value) => {
            return sum + value
          },
          []
        ),
        3,
        'from the first value of the input'
      )
    }).not.toThrow()
  })

  it('should reduce from the first value given, handing the reducer (accumulator, value, key)', () => {
    const calls: unknown[][] = []
    const result = reduceWith<string, number, number>(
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
      [10, 1, 'a'],
      [11, 2, 'b'],
    ])
  })

  it('should reduce from the first value of the input when none is given, starting at the second', () => {
    const calls: unknown[][] = []
    const result = reduceWith<string, number, number>(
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
      [1, 2, 'b'],
      [3, 3, 'c'],
    ])
  })

  it('should take undefined as a first value', () => {
    const calls: unknown[][] = []
    const result = reduceWith<string, number, number | undefined>(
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
    expect(calls).toEqual([
      [undefined, 1, 'a'],
      [1, 2, 'b'],
    ])
  })

  it('should give the first value on an input of one and none given', () => {
    const calls: unknown[][] = []
    const result = reduceWith<string, number, number>(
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

  it('should throw a TypeError on an empty input with no first value.', () => {
    expect(() => {
      return reduceWith<string, number, number>(
        [],
        (sum: number, value: number) => {
          return sum + value
        },
        []
      )
    }).toThrow(TypeError)
  })

  it('should give undefined on an empty input with undefined as the first value', () => {
    const result = reduceWith<string, number, number | undefined>(
      [],
      () => {
        return 1
      },
      [undefined]
    )
    expect(result).toBeUndefined()
  })

  it('should give the first value given on an empty input', () => {
    const calls: unknown[][] = []
    const result = reduceWith<string, number, number>(
      [],
      (...args) => {
        calls.push(args)
        return args[0]
      },
      [5]
    )
    expect(result).toBe(5)
    expect(calls).toEqual([])
  })

  it('should hand the reducer the types of the pairs, and give that of the accumulator', () => {
    const entries: [string, number][] = [['a', 1]]
    const result = reduceWith(
      entries,
      (text, value, key) => {
        expectTypeOf(value).toEqualTypeOf<number>()
        expectTypeOf(key).toEqualTypeOf<string>()
        return `${text}${key}${value}`
      },
      ['=']
    )
    expect(result).toBe('=a1')
    expectTypeOf(result).toEqualTypeOf<string>()
  })
})
