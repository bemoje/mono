import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasActions } from '../../../src/actions/search/searchActions'
import { it } from 'vitest'

describe(hasActions.name, () => {
  it('should be so for open, also with the app of the OS, pipe and clip', () => {
    expect(hasActions({ open: '' })).toBe(true)
    expect(hasActions({ pipe: true })).toBe(true)
    expect(hasActions({ clip: 'paths' })).toBe(true)
  })

  it('should not be so without any, or with pipe turned off', () => {
    expect(hasActions({})).toBe(false)
    expect(hasActions({ pipe: false })).toBe(false)
  })
})
