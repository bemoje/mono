import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { unionOf } from '../unionOf'

describe(unionOf.name, () => {
  it('should give every path once, in the order first found', () => {
    expect(unionOf(['a', 'b'], new Set(['c', 'a']))).toEqual(['a', 'b', 'c'])
    expect(unionOf()).toEqual([])
  })
})
