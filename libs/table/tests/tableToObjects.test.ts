import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { objectsToTable } from '../src/objectsToTable'
import { tableToObjects } from '../src/tableToObjects'

describe(tableToObjects.name, () => {
  const HEADERS = ['name', 'sex', 'age']
  const ROWS = [
    ['Mark', 'M', 2],
    ['Anna', 'F', 3],
  ]
  const OBJECTS = [
    { name: 'Mark', sex: 'M', age: 2 },
    { name: 'Anna', sex: 'F', age: 3 },
  ]

  it('examples', () => {
    expect(() => {
      const table = [
        ['a', 'b'],
        ['1', '2'],
      ]
      assert.deepStrictEqual(tableToObjects(table), [{ a: '1', b: '2' }], 'the first row is the header')
      const options = { headers: ['x', 'y'], ignoreHeaders: ['y'] }
      assert.deepStrictEqual(tableToObjects(table, options), [{ x: 'a' }, { x: '1' }], 'headers of your own')
    }).not.toThrow()
  })

  it('should take the first row as the headers when none are given', () => {
    expect(tableToObjects([HEADERS, ...ROWS])).toEqual(OBJECTS)
  })

  it('should take every row as a row when headers are given', () => {
    expect(tableToObjects(ROWS, { headers: HEADERS })).toEqual(OBJECTS)
  })

  it('should read back what objectsToTable gives', () => {
    expect(tableToObjects(objectsToTable(OBJECTS))).toEqual(OBJECTS)
  })

  it('should give no objects for a table that is empty or has a header row only', () => {
    expect(tableToObjects([])).toEqual([])
    expect(tableToObjects([HEADERS])).toEqual([])
    expect(tableToObjects([], { headers: HEADERS })).toEqual([])
  })

  it('should leave out the ignored headers, one that is not there too, and all of them', () => {
    expect(tableToObjects(ROWS, { headers: HEADERS, ignoreHeaders: new Set(['sex', 'city']) })).toEqual([
      { name: 'Mark', age: 2 },
      { name: 'Anna', age: 3 },
    ])
    expect(tableToObjects([HEADERS, ...ROWS], { ignoreHeaders: HEADERS })).toEqual([{}, {}])
  })

  it('should throw for a row with fewer or more cells than there are headers, naming the row by its index', () => {
    expect(() => {
      return tableToObjects([['a', 'b'], [1, 2], [3]])
    }).toThrow('Row 2 has 1 cells, but there are 2 headers.')
    expect(() => {
      return tableToObjects([[1, 2, 3]], { headers: ['a', 'b'] })
    }).toThrow('Row 0 has 3 cells, but there are 2 headers.')
  })

  it('should make an own key of a __proto__ header', () => {
    const [row] = tableToObjects([[{ admin: true }]], { headers: ['__proto__'] })
    expect(Object.keys(row)).toEqual(['__proto__'])
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype)
    expect(row.admin).toBeUndefined()
  })

  it('should make text of the cells of a header row, empty for null and undefined, the last of equal ones kept', () => {
    const table = [
      [null, undefined, 1],
      ['a', 'b', 'c'],
    ]
    expect(tableToObjects(table)).toEqual([{ '': 'b', '1': 'c' }])
    const sparse: string[] = []
    sparse[1] = 'b'
    expect(tableToObjects([sparse, [1, 2]])).toEqual([{ '': 1, 'b': 2 }])
  })

  it('should type the values as the cells, and take readonly rows', () => {
    expectTypeOf(tableToObjects([['a']])).toEqualTypeOf<Record<string, string>[]>()
    const rows = [['Ann', 30]] as const
    expectTypeOf(tableToObjects(rows, { headers: ['name', 'age'] as const })).toEqualTypeOf<
      Record<string, 'Ann' | 30>[]
    >()
    expectTypeOf(tableToObjects(objectsToTable([{ a: 1 }]))).toEqualTypeOf<
      Record<string, string | number | undefined>[]
    >()
  })
})
