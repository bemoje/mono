import { braceOfExtnames } from '../braceOfExtnames'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(braceOfExtnames.name, () => {
  it('should give a brace of the extnames without their dots', () => {
    expect(braceOfExtnames(['.ts', '.tsx', 'mts'])).toBe('{ts,tsx,mts}')
  })

  it('should give one extname as it is, with no brace', () => {
    expect(braceOfExtnames(['.ts'])).toBe('ts')
  })
})
