import { describe } from 'vitest'
import { escapeOfPath } from './escapeOfPath'
import { expect } from 'vitest'
import { it } from 'vitest'
import { minimatch } from 'minimatch'

describe(escapeOfPath.name, () => {
  it('should make a path a glob that matches it alone', () => {
    expect(minimatch('a(b)/c', escapeOfPath('a(b)/c'))).toBe(true)
    expect(minimatch('ab/c', escapeOfPath('a(b)/c'))).toBe(false)
  })
})
