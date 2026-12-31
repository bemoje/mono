import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCycle } from '../src/findCycle'
import { it } from 'vitest'

describe(findCycle.name, () => {
  it('names the cycle, its first node again at the end', () => {
    const edges: Record<string, string[]> = { a: ['b'], b: ['c'], c: ['a'], d: [] }
    expect(
      findCycle(['d', 'a', 'b', 'c'], (node) => {
        return edges[node] ?? []
      })
    ).toEqual(['a', 'b', 'c', 'a'])
  })

  it('finds none in a graph without one, and a node that depends on itself is one', () => {
    expect(
      findCycle(['a', 'b'], (node) => {
        return node === 'a' ? ['b'] : []
      })
    ).toBeUndefined()
    expect(
      findCycle(['a'], () => {
        return ['a']
      })
    ).toEqual(['a', 'a'])
  })
})
