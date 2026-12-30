import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCycles } from '../../src/internal/findCycles'
import { it } from 'vitest'

describe(findCycles.name, () => {
  it('should find each group of nodes that reach each other, and a node with an edge to itself', () => {
    const edges = new Map([
      ['a', ['b']],
      ['b', ['c', 'x']],
      ['c', ['a']],
      ['d', ['d']],
      ['e', ['a']],
    ])
    expect(findCycles(edges)).toEqual([['a', 'b', 'c'], ['d']])
  })

  it('should find none in a graph without a cycle', () => {
    expect(
      findCycles(
        new Map([
          ['a', ['b']],
          ['b', []],
        ])
      )
    ).toEqual([])
  })
})
