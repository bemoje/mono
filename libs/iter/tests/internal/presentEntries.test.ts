import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { presentEntries } from '../../src/internal/presentEntries'

describe(presentEntries.name, () => {
  it('should give each entry with its own index, skipping a hole at the start, middle and end', () => {
    const sparse: number[] = []
    sparse[1] = 10
    sparse[3] = 30
    sparse.length = 5
    expect(presentEntries(sparse)).toEqual([
      [1, 10],
      [3, 30],
    ])
  })
  it('should keep an undefined value that is there', () => {
    expect(presentEntries([undefined])).toEqual([[0, undefined]])
  })
  it('should not change when the array does', () => {
    const array = ['a', 'b']
    const entries = presentEntries(array)
    array.shift()
    expect(entries).toEqual([
      [0, 'a'],
      [1, 'b'],
    ])
    expectTypeOf(entries).toEqualTypeOf<[index: number, value: string][]>()
  })
})
