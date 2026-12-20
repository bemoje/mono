import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { presentEntries } from './presentEntries'

describe(presentEntries.name, () => {
  it('should give each entry with its own index, skipping a hole at the start, middle and end', () => {
    const sparse: number[] = []
    sparse[1] = 10
    sparse[3] = 30
    sparse.length = 5
    expect(Array.from(presentEntries(sparse))).toEqual([
      [1, 10],
      [3, 30],
    ])
  })
  it('should keep an undefined value that is there', () => {
    expect(Array.from(presentEntries([undefined]))).toEqual([[0, undefined]])
  })
})
