import { alternatives } from '../../src/util/alternatives'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(alternatives.name, () => {
  it('should split a term on the bar', () => {
    expect(alternatives('ts|json')).toEqual(['ts', 'json'])
    expect(alternatives('ts')).toEqual(['ts'])
  })

  it('should leave out an alternative that is empty', () => {
    expect(alternatives('|a||b|')).toEqual(['a', 'b'])
    expect(alternatives('|')).toEqual([])
    expect(alternatives('')).toEqual([])
  })
})
