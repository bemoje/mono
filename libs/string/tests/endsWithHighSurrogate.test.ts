import assert from 'node:assert'
import { describe } from 'vitest'
import { endsWithHighSurrogate } from '../src/endsWithHighSurrogate'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(endsWithHighSurrogate.name, () => {
  it('examples', () => {
    expect(() => {
      const cut = 'a😀'.slice(0, 2)
      assert.strictEqual(endsWithHighSurrogate(cut), true, 'cut inside a character')
      assert.strictEqual(endsWithHighSurrogate('a😀'), false, 'whole')
    }).not.toThrow()
  })

  it('should be false for the empty string and for plain text', () => {
    expect(endsWithHighSurrogate('')).toBe(false)
    expect(endsWithHighSurrogate('Hello, world!')).toBe(false)
  })

  it('should be true for the first and the last high surrogate', () => {
    for (const code of [0xd800, 0xd801, 0xdbfe, 0xdbff]) {
      expect(endsWithHighSurrogate(`abc${String.fromCharCode(code)}`), code.toString(16)).toBe(true)
    }
  })

  it('should be false for the code before and after them, a low surrogate among them', () => {
    for (const code of [0xd7ff, 0xdc00, 0xdfff]) {
      expect(endsWithHighSurrogate(`abc${String.fromCharCode(code)}`), code.toString(16)).toBe(false)
    }
  })

  it('should only look at the end', () => {
    expect(endsWithHighSurrogate('\uD83Dabc')).toBe(false)
  })

  it('should take a string and give a boolean', () => {
    expectTypeOf(endsWithHighSurrogate).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(endsWithHighSurrogate).returns.toEqualTypeOf<boolean>()
  })
})
