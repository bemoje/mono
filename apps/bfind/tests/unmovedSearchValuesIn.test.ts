import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { unmovedSearchValuesIn } from '../src/unmovedSearchValuesIn'

describe(unmovedSearchValuesIn.name, () => {
  it('should give no mistake of a config without one', () => {
    expect(unmovedSearchValuesIn({})).toEqual([])
  })

  it('should name each value where it is', () => {
    const place = ['presets', 'bfind search', 'old']
    const [mistake, ...others] = unmovedSearchValuesIn({ unmovedSearchValues: [{ place, value: 'C:/(b+' }] })
    expect(others).toEqual([])
    expect(mistake.place).toEqual(place)
    expect(mistake.problem).toContain('C:/(b+, which cannot be moved')
  })
})
