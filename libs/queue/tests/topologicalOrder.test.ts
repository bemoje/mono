import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { topologicalOrder } from '../src/topologicalOrder'

describe(topologicalOrder.name, () => {
  it('keeps the order given when nothing is declared', () => {
    expect(
      topologicalOrder(['c', 'a', 'b'], () => {
        return []
      })
    ).toEqual(['c', 'a', 'b'])
  })

  it('puts a name after what it waits on, and otherwise as given', () => {
    const waits: Record<string, string[]> = { deploy: ['build', 'migrate'], migrate: ['build'] }
    expect(
      topologicalOrder(['deploy', 'notify', 'migrate', 'build'], (name) => {
        return waits[name] ?? []
      })
    ).toEqual(['notify', 'build', 'migrate', 'deploy'])
  })

  it('takes the higher priority first among those free to go', () => {
    const priority: Record<string, number> = { b: 2 }
    expect(
      topologicalOrder(
        ['a', 'b'],
        () => {
          return []
        },
        (name) => {
          return priority[name] ?? 0
        }
      )
    ).toEqual(['b', 'a'])
  })

  it('puts names on a cycle last, as given', () => {
    const waits: Record<string, string[]> = { a: ['b'], b: ['a'] }
    expect(
      topologicalOrder(['a', 'b', 'c'], (name) => {
        return waits[name] ?? []
      })
    ).toEqual(['c', 'a', 'b'])
  })
})
