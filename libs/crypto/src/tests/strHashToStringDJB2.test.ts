import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { strHashToStringDJB2 } from '../strHashToStringDJB2'

describe(strHashToStringDJB2.name, () => {
  it('should return a numeric hash', () => {
    expect(typeof strHashToStringDJB2('hello')).toBe('number')
  })

  it('should return consistent hashes for the same input', () => {
    expect(strHashToStringDJB2('test')).toBe(strHashToStringDJB2('test'))
  })

  it('should return different hashes for different inputs', () => {
    expect(strHashToStringDJB2('abc')).not.toBe(strHashToStringDJB2('xyz'))
  })

  it('should handle empty string', () => {
    expect(strHashToStringDJB2('')).toBe(5381)
  })

  it('should give the DJB2 hash of a short string', () => {
    expect(strHashToStringDJB2('hello')).toBe(261238937)
    expect(strHashToStringDJB2('abc')).toBe(193485963)
    expect(strHashToStringDJB2('你好')).toBe(6553378)
    expect(strHashToStringDJB2('hello world')).toBe(894552257)
  })

  it('should keep the hash of a longer string within 32 bits, unsigned, as DJB2 does', () => {
    // The values of a reference written with BigInt: hash = (hash * 33 + code) mod 2^32
    expect(strHashToStringDJB2('The quick brown fox')).toBe(2546203896)
    expect(strHashToStringDJB2('a'.repeat(100))).toBe(4215223337)
    expect(strHashToStringDJB2('你好，世界! 👋')).toBe(2508234969)
  })
})
