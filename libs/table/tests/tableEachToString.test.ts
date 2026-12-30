import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { tableEachToString } from '../src/tableEachToString'

describe(tableEachToString.name, () => {
  it('examples', () => {
    expect(() => {
      const table = [
        ['a', 1],
        [true, null],
      ]
      assert.deepStrictEqual(tableEachToString(table), [
        ['a', '1'],
        ['true', ''],
      ])
    }).not.toThrow()
  })

  it('should give empty text for null, undefined and a hole, and for nothing else', () => {
    const sparse: unknown[] = [null, undefined]
    sparse[3] = 0
    expect(tableEachToString([sparse, [false, NaN, '']])).toStrictEqual([
      ['', '', '', '0'],
      ['false', 'NaN', ''],
    ])
  })

  it('should keep the shape of the table, also with no rows, empty rows and rows of several lengths', () => {
    expect(tableEachToString([])).toEqual([])
    expect(tableEachToString([[], [1], [2, 3]])).toEqual([[], ['1'], ['2', '3']])
  })

  it('should give a copy, and leave the input as it is', () => {
    const table = [['a']]
    const result = tableEachToString(table)
    expect(result).toEqual(table)
    expect(result).not.toBe(table)
    expect(result[0]).not.toBe(table[0])
  })

  it('should take a readonly table of any cell', () => {
    expectTypeOf(tableEachToString([[1, 'a']] as const)).toEqualTypeOf<string[][]>()
    expectTypeOf(tableEachToString).parameter(0).toEqualTypeOf<readonly (readonly unknown[])[]>()
  })
})
