import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { hashToUint32DJB2 } from '../src/hashToUint32DJB2'

describe(hashToUint32DJB2.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(hashToUint32DJB2('hello'), 261238937, 'a number')
    }).not.toThrow()
  })

  it('should return consistent hashes for the same input', () => {
    expect(hashToUint32DJB2('test')).toBe(hashToUint32DJB2('test'))
  })

  it('should return different hashes for different inputs', () => {
    expect(hashToUint32DJB2('abc')).not.toBe(hashToUint32DJB2('xyz'))
  })

  it('should handle empty string', () => {
    expect(hashToUint32DJB2('')).toBe(5381)
  })

  it('should give the DJB2 hash of a short string', () => {
    expect(hashToUint32DJB2('hello')).toBe(261238937)
    expect(hashToUint32DJB2('abc')).toBe(193485963)
    expect(hashToUint32DJB2('你好')).toBe(6553378)
    expect(hashToUint32DJB2('hello world')).toBe(894552257)
  })

  it('should keep the hash of a longer string within 32 bits, unsigned, as DJB2 does', () => {
    // The values of a reference written with BigInt: hash = (hash * 33 + code) mod 2^32
    expect(hashToUint32DJB2('The quick brown fox')).toBe(2546203896)
    expect(hashToUint32DJB2('a'.repeat(100))).toBe(4215223337)
    expect(hashToUint32DJB2('你好，世界! 👋')).toBe(2508234969)
  })

  it('should take a string and give a number', () => {
    expectTypeOf(hashToUint32DJB2).parameters.toEqualTypeOf<[string: string]>()
    expectTypeOf(hashToUint32DJB2).returns.toEqualTypeOf<number>()
  })
})
