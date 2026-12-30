import assert from 'node:assert'
import { countValues } from '../src/countValues'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sort } from '../src/sort'

describe(countValues.name, () => {
  it('examples', () => {
    expect(() => {
      const counts = countValues('banana')
      assert.deepStrictEqual(
        [...counts],
        [
          ['b', 1],
          ['a', 3],
          ['n', 2],
        ],
        'counts'
      )
      const mostFirst = sort(counts, (a, b) => {
        return b - a
      })
      assert.deepStrictEqual([...mostFirst.keys()], ['a', 'n', 'b'], 'the most first')
    }).not.toThrow()
  })

  it('should give the values in the order they are first seen, not by how often they occur', () => {
    expect([...countValues(['a', 'b', 'b', 'c', 'c', 'c', 'a'])]).toEqual([
      ['a', 2],
      ['b', 2],
      ['c', 3],
    ])
  })

  it('should give a plain Map, empty for an empty iterable', () => {
    const counts = countValues([])
    expect(counts.constructor).toBe(Map)
    expect(counts.size).toBe(0)
  })

  it('should read any iterable once', () => {
    function* numbers() {
      yield 1
      yield 2
      yield 1
    }
    expect(countValues(numbers())).toEqual(
      new Map([
        [1, 2],
        [2, 1],
      ])
    )
    expect(countValues(new Set(['x', 'y']))).toEqual(
      new Map([
        ['x', 1],
        ['y', 1],
      ])
    )
  })

  it('should read a string by code points', () => {
    expect([...countValues('😀a😀')]).toEqual([
      ['😀', 2],
      ['a', 1],
    ])
  })

  it('should count objects by reference, and NaN, undefined and null as values', () => {
    const one = { id: 1 }
    const counts = countValues([one, { id: 1 }, one, NaN, NaN, undefined, null])
    expect(counts.get(one)).toBe(2)
    expect(counts.get(NaN)).toBe(2)
    expect(counts.get(undefined)).toBe(1)
    expect(counts.get(null)).toBe(1)
    expect(counts.size).toBe(5)
  })

  it('should say what is wrong with what is no iterable', () => {
    expect(() => {
      // @ts-expect-error null is no iterable
      countValues(null)
    }).toThrow(new TypeError('countValues takes an iterable, not null: for none, give an empty one.'))
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      countValues(Promise.resolve([]))
    }).toThrow(new TypeError('countValues takes an iterable, not a Promise: await it first.'))
  })

  it('should type the keys as the values of the iterable', () => {
    expectTypeOf(countValues(['a', 'b'])).toEqualTypeOf<Map<string, number>>()
    expectTypeOf(countValues(new Set<'a' | 1>())).toEqualTypeOf<Map<'a' | 1, number>>()
    expectTypeOf(countValues('text')).toEqualTypeOf<Map<string, number>>()
    expectTypeOf(countValues<number>)
      .parameter(0)
      .toEqualTypeOf<Iterable<number>>()
  })
})
