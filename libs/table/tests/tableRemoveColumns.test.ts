import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { objectsToTable } from '../src/objectsToTable'
import { tableRemoveColumns } from '../src/tableRemoveColumns'

describe(tableRemoveColumns.name, () => {
  const TABLE = [
    ['name', 'age', 'city'],
    ['Ann', 30, 'Oslo'],
    ['Bo', 25, null],
  ]

  it('examples', () => {
    expect(() => {
      const table = [
        ['a', 'b', 'c'],
        [1, 2, 3],
      ]
      assert.deepStrictEqual(tableRemoveColumns(table, 'a', 'c'), [['b'], [2]])
    }).not.toThrow()
  })

  it('should remove the first, a middle and the last column', () => {
    expect(tableRemoveColumns(TABLE, 'name')[1]).toEqual([30, 'Oslo'])
    expect(tableRemoveColumns(TABLE, 'age')[1]).toEqual(['Ann', 'Oslo'])
    expect(tableRemoveColumns(TABLE, 'city')).toEqual([
      ['name', 'age'],
      ['Ann', 30],
      ['Bo', 25],
    ])
  })

  it('should remove every column of a header, and none for a header that is not there', () => {
    const table = [
      ['a', 'b', 'a'],
      [1, 2, 3],
    ]
    expect(tableRemoveColumns(table, 'a')).toEqual([['b'], [2]])
    expect(tableRemoveColumns(table, 'x')).toEqual(table)
  })

  it('should give a copy, also when nothing is removed', () => {
    const result = tableRemoveColumns(TABLE)
    expect(result).toEqual(TABLE)
    expect(result).not.toBe(TABLE)
    expect(result[1]).not.toBe(TABLE[1])
    const empty: string[][] = []
    expect(tableRemoveColumns(empty, 'a')).toEqual([])
    expect(tableRemoveColumns(empty, 'a')).not.toBe(empty)
  })

  it('should read a header as text, empty for null', () => {
    const table = [
      [2024, null, 'a'],
      [1, 2, 3],
    ]
    expect(tableRemoveColumns(table, '2024', '')).toEqual([['a'], [3]])
  })

  it('should keep the cells of a row that is longer than the headers, and each cell in its column after a hole', () => {
    const sparse: (string | number)[] = [1]
    sparse[2] = 3
    expect(tableRemoveColumns([['a', 'b', 'c'], sparse, [1, 2, 3, 4]], 'a')).toStrictEqual([
      ['b', 'c'],
      [undefined, 3],
      [2, 3, 4],
    ])
  })

  it('should type the cells as those of the table, and take a readonly one', () => {
    expectTypeOf(tableRemoveColumns([['a'], [1]], 'a')).toEqualTypeOf<(string | number)[][]>()
    expectTypeOf(tableRemoveColumns([['a']] as const, 'a')).toEqualTypeOf<'a'[][]>()
    expectTypeOf(tableRemoveColumns(objectsToTable([{ a: 1 }]), 'a')).toEqualTypeOf<
      (string | number | undefined)[][]
    >()
  })
})
