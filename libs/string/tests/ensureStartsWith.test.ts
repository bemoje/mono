import assert from 'node:assert'
import { describe } from 'vitest'
import { ensureStartsWith } from '../src/ensureStartsWith'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(ensureStartsWith.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(ensureStartsWith('json', '.'), '.json', 'put in front')
      assert.strictEqual(ensureStartsWith('.json', '.'), '.json', 'there already')
    }).not.toThrow()
  })

  it('should give the prefix for the empty string', () => {
    expect(ensureStartsWith('', '.')).toBe('.')
  })

  it('should leave the text for an empty prefix', () => {
    expect(ensureStartsWith('json', '')).toBe('json')
    expect(ensureStartsWith('', '')).toBe('')
  })

  it('should take two strings and give a string', () => {
    expectTypeOf(ensureStartsWith).parameters.toEqualTypeOf<[text: string, prefix: string]>()
    expectTypeOf(ensureStartsWith).returns.toEqualTypeOf<string>()
  })
})
