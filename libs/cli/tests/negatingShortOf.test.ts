import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { createOption } from '../src/lib/internal/createOption'
import { negatingShortOf } from '../src/negatingShortOf'

describe(negatingShortOf.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(negatingShortOf(createOption('-i, --interactive', { negate: true })), 'I')
    }).not.toThrow()
  })

  it('should give none without negate', () => {
    expect(negatingShortOf(createOption('-i, --interactive'))).toBeUndefined()
  })

  it('should give none for a short flag that is not a lowercase letter, or without one', () => {
    for (const flags of ['-I, --interactive', '-1, --one', '--interactive'] as const) {
      expect(negatingShortOf(createOption(flags, { negate: true })), flags).toBeUndefined()
    }
  })

  it('should give none for an option that takes a value', () => {
    expect(negatingShortOf(createOption('-c, --cwd <dir>', { negate: true }))).toBeUndefined()
  })
})
