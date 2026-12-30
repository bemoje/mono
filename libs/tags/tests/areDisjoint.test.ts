import { areDisjoint } from '../src/areDisjoint'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(areDisjoint.name, () => {
  it('should tell whether no path is in both', () => {
    expect(areDisjoint(['a'], ['b'])).toBe(true)
    expect(areDisjoint(['a', 'b'], new Set(['b']))).toBe(false)
  })
})
