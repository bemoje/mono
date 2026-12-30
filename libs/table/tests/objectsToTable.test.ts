import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { objectsToTable } from '../src/objectsToTable'

describe(objectsToTable.name, () => {
  const PEOPLE = [
    { name: 'John', age: 30 },
    { name: 'Jane', age: 25 },
  ]

  it('examples', () => {
    expect(() => {
      const objects = [{ a: 1 }, { a: 2, b: 3 }]
      assert.deepStrictEqual(
        objectsToTable(objects, { emptyCell: '' }),
        [
          ['a', 'b'],
          [1, ''],
          [2, 3],
        ],
        'columns as first seen'
      )
      assert.deepStrictEqual(objectsToTable(objects, { headers: ['b'] }), [['b'], [undefined], [3]], 'headers')
    }).not.toThrow()
  })

  it('should give the columns as first seen, not sorted', () => {
    expect(objectsToTable(PEOPLE)).toEqual([
      ['name', 'age'],
      ['John', 30],
      ['Jane', 25],
    ])
    expect(objectsToTable<object>([{ b: 1 }, { c: 2, a: 3 }])[0]).toEqual(['b', 'c', 'a'])
  })

  it('should give the columns of the headers, in their order, with an empty one for a header no object has', () => {
    expect(objectsToTable(PEOPLE, { headers: ['age', 'city', 'name'], emptyCell: '-' })).toEqual([
      ['age', 'city', 'name'],
      [30, '-', 'John'],
      [25, '-', 'Jane'],
    ])
  })

  it('should give undefined, or emptyCell, for a property that is missing or undefined', () => {
    const objects = [{ name: 'John', age: 30 }, { name: 'Jane' }, { name: 'Joe', age: undefined }]
    expect(objectsToTable(objects)).toStrictEqual([
      ['name', 'age'],
      ['John', 30],
      ['Jane', undefined],
      ['Joe', undefined],
    ])
    expect(objectsToTable(objects, { emptyCell: null }).slice(1)).toEqual([
      ['John', 30],
      ['Jane', null],
      ['Joe', null],
    ])
  })

  it('should keep null and every other falsy value', () => {
    const objects = [{ a: null, b: 0, c: '', d: false }]
    expect(objectsToTable(objects, { emptyCell: 'empty' })[1]).toEqual([null, 0, '', false])
  })

  it('should give a header row of its own, not the array of the caller', () => {
    const headers = ['name']
    const [headerRow] = objectsToTable(PEOPLE, { headers })
    headerRow.push('age')
    expect(headers).toEqual(['name'])
  })

  it('should give only a header row for no objects', () => {
    expect(objectsToTable([])).toEqual([[]])
    expect(objectsToTable([], { headers: ['a'] })).toEqual([['a']])
  })

  it('should give an empty cell for a header that every object inherits, as constructor', () => {
    const objects = [{ constructor: 'Bob' }, {}, JSON.parse('{ "__proto__": "own" }')]
    expect(objectsToTable<object>(objects)).toStrictEqual([
      ['constructor', '__proto__'],
      ['Bob', undefined],
      [undefined, undefined],
      [undefined, 'own'],
    ])
  })

  it('should read the getter of a class for a header that names it', () => {
    class Person {
      constructor(readonly name: string) {}
      get initial() {
        return this.name[0]
      }
    }
    expect(objectsToTable([new Person('Ann')], { headers: ['name', 'initial'] })[1]).toEqual(['Ann', 'A'])
  })

  it('should type a cell as a value of the objects or as emptyCell', () => {
    interface Person {
      name: string
      age?: number
    }
    const people: readonly Person[] = []
    expectTypeOf(objectsToTable(people)).toEqualTypeOf<
      [headers: string[], ...rows: (string | number | undefined)[][]]
    >()
    expectTypeOf(objectsToTable(people, { emptyCell: null })).toEqualTypeOf<
      [headers: string[], ...rows: (string | number | null)[][]]
    >()
    expectTypeOf(objectsToTable([] as ({ a: 1 } | { b: 'x' })[], { emptyCell: 0 as const })).toEqualTypeOf<
      [headers: string[], ...rows: (1 | 'x' | 0)[][]]
    >()
  })
})
