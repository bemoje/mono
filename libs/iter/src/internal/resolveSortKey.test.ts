import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { resolveSortKey } from './resolveSortKey'

type Person = { name: string; age: number }
type Args = [value: Person, index: number]

const ann: Person = { name: 'Ann', age: 31 }
const byAge = (person: Person) => {
  return person.age
}

describe(resolveSortKey.name, () => {
  it('should give a selector as it is, with no order', () => {
    expect(resolveSortKey<Args>(byAge)).toEqual({ by: byAge, order: {} })
  })
  it('should give the name of a property as the selector that reads it from the value', () => {
    const { by, order } = resolveSortKey<Args>('name')
    expect(by(ann, 0)).toBe('Ann')
    expect(order).toEqual({})
  })
  it('should keep the order of a key that has one, its selector as it is', () => {
    expect(resolveSortKey<Args>({ by: byAge, numeric: true, descending: true })).toEqual({
      by: byAge,
      order: { numeric: true, descending: true },
    })
  })
  it('should read the property that a key with an order names', () => {
    const { by, order } = resolveSortKey<Args>({ by: 'name', natural: true, locale: 'da' })
    expect(by(ann, 0)).toBe('Ann')
    expect(order).toEqual({ natural: true, locale: 'da' })
  })
  it('should read a property that a number or a symbol names', () => {
    const mark = Symbol('mark')
    const pair = Object.assign(['a', 2] as [string, number], { [mark]: 5 })
    expect(resolveSortKey<[typeof pair]>(1).by(pair)).toBe(2)
    expect(resolveSortKey<[typeof pair]>(mark).by(pair)).toBe(5)
  })
})
