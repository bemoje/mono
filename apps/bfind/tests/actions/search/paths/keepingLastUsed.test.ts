import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { keepingLastUsed } from '../../../../src/actions/search/paths/keepingLastUsed'

describe(keepingLastUsed.name, () => {
  it('should make a value anew only after its key left, as the one used longest ago', () => {
    const made: string[] = []
    const kept = keepingLastUsed<string>(2)
    const get = (key: string) => {
      return kept(key, () => {
        made.push(key)
        return key.toUpperCase()
      })
    }
    expect(['a', 'b', 'a', 'c', 'a', 'b'].map(get)).toEqual(['A', 'B', 'A', 'C', 'A', 'B'])
    // `b` left for `c`, as `a` was used after it
    expect(made).toEqual(['a', 'b', 'c', 'b'])
  })
})
