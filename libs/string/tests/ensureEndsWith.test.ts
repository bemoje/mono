import assert from 'node:assert'
import { describe } from 'vitest'
import { ensureEndsWith } from '../src/ensureEndsWith'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(ensureEndsWith.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(ensureEndsWith('52', ' kg'), '52 kg', 'appended')
      assert.strictEqual(ensureEndsWith('52 kg', ' kg'), '52 kg', 'there already')
    }).not.toThrow()
  })

  it('should give the suffix for the empty string', () => {
    expect(ensureEndsWith('', 'Hello!')).toBe('Hello!')
  })

  it('should leave the text for an empty suffix', () => {
    expect(ensureEndsWith('Hello!', '')).toBe('Hello!')
    expect(ensureEndsWith('', '')).toBe('')
  })

  it('should take two strings and give a string', () => {
    expectTypeOf(ensureEndsWith).parameters.toEqualTypeOf<[text: string, suffix: string]>()
    expectTypeOf(ensureEndsWith).returns.toEqualTypeOf<string>()
  })
})
