import { describe } from 'vitest'
import { digitRunsOf } from '../../src/internal/digitRunsOf'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(digitRunsOf.name, () => {
  it('should give the runs of digits and of what is no digit, in their order', () => {
    expect(digitRunsOf('file10b')).toEqual(['file', '10', 'b'])
    expect(digitRunsOf('1.20.3')).toEqual(['1', '.', '20', '.', '3'])
  })
  it('should give one run for a string of digits only, or of none', () => {
    expect(digitRunsOf('007')).toEqual(['007'])
    expect(digitRunsOf('abc')).toEqual(['abc'])
  })
  it('should give no run for an empty string', () => {
    expect(digitRunsOf('')).toEqual([])
  })
})
