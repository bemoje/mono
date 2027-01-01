import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { truncateLine } from '../../../src/internal/help/truncateLine'

describe(truncateLine.name, () => {
  it('should not cut a character in half', () => {
    const line = 'ab\u{1F600}cdefgh'
    const cut = truncateLine(line, 7, (text) => {
      return text.length
    })
    expect(cut).toBe('ab ...')
    expect(() => {
      return encodeURIComponent(cut)
    }).not.toThrow()
  })
})
