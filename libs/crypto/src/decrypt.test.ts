import { decrypt } from './decrypt'
import { describe } from 'vitest'
import { encrypt } from './encrypt'
import { expect } from 'vitest'
import { it } from 'vitest'

// What encrypt() returned before it sealed its data: AES-256-CBC, the IV and the data in hex, with no "gcm:" in front
const LEGACY = {
  hello: 'a17186277907a6460a01db531df3999e6526480baed329d7e1e4e4c726379118',
  unicode: '41366ef83ffaf838540aaef58fb93abff19e5a52cdc5e90ac7fef238d95fc541428d2642749696fff6918717bbb8836c',
  empty: '178beb82eadfe6b3559aa81d838e0401557c5267c8dff5b05748ab72ff8b344e',
}

const WRONG_KEY_OR_CHANGED = 'Could not decrypt: the key is wrong, or the data was changed'
const NOT_ENCRYPTED = 'Could not decrypt: this is not something that encrypt() returned'

describe(decrypt.name, () => {
  it('examples', () => {
    const encrypted = encrypt('secret-key-123', 'Hello, World!')
    expect(decrypt('secret-key-123', encrypted)).toBe('Hello, World!')
  })

  it('should decrypt data encrypted with encrypt function', () => {
    const testCases = [
      'simple text',
      'text with spaces and symbols!@#$%',
      '你好，世界! 👋',
      '',
      'a'.repeat(1000), // long string
    ]
    for (const message of testCases) {
      expect(decrypt('test-key-123', encrypt('test-key-123', message))).toBe(message)
    }
  })

  it('should handle different key types', () => {
    for (const key of ['short', 'very-long-key-with-many-characters', '123456789', 'key with spaces']) {
      expect(decrypt(key, encrypt(key, 'test message'))).toBe('test message')
    }
  })

  it('should throw on incorrect key', () => {
    const encrypted = encrypt('correct-key', 'secret message')
    expect(() => decrypt('wrong-key', encrypted)).toThrow(WRONG_KEY_OR_CHANGED)
  })

  it('should throw when any part of what encrypt() returned was changed', () => {
    // Three blocks of text, so that a change in the first block of the data is far from its end
    const encrypted = encrypt('key', 'a message that is longer than two blocks')
    const withOtherDigitAt = (index: number) =>
      encrypted.slice(0, index) + (encrypted[index] === '0' ? '1' : '0') + encrypted.slice(index + 1)
    const parts = { salt: 4, iv: 36, tag: 60, firstByteOfData: 92, lastByteOfData: encrypted.length - 1 }
    for (const [part, index] of Object.entries(parts)) {
      expect(() => decrypt('key', withOtherDigitAt(index)), part).toThrow(WRONG_KEY_OR_CHANGED)
    }
    // Data cut off, or with more after it
    expect(() => decrypt('key', encrypted.slice(0, -2))).toThrow(WRONG_KEY_OR_CHANGED)
    expect(() => decrypt('key', `${encrypted}00`)).toThrow(WRONG_KEY_OR_CHANGED)
  })

  it('should throw on what encrypt() cannot have returned', () => {
    // Nothing after "gcm:", too short for a salt, an IV and a tag, not hex, half a byte
    expect(() => decrypt('key', 'gcm:')).toThrow(NOT_ENCRYPTED)
    expect(() => decrypt('key', `gcm:${'0'.repeat(86)}`)).toThrow(NOT_ENCRYPTED)
    expect(() => decrypt('key', `gcm:${'0'.repeat(88)}xy`)).toThrow(NOT_ENCRYPTED)
    expect(() => decrypt('key', `gcm:${'0'.repeat(89)}`)).toThrow(NOT_ENCRYPTED)
  })

  it('should take the hex in upper case too', () => {
    const encrypted = encrypt('key', 'text')
    expect(decrypt('key', `gcm:${encrypted.slice(4).toUpperCase()}`)).toBe('text')
  })

  describe('what encrypt() returned before it sealed its data', () => {
    it('should still decrypt it', () => {
      expect(decrypt('secret-key-123', LEGACY.hello)).toBe('Hello, World!')
      expect(decrypt('key123', LEGACY.unicode)).toBe('你好，世界! 👋')
      expect(decrypt('key123', LEGACY.empty)).toBe('')
    })

    it('should throw on malformed data', () => {
      // Too short (the IV is 32 hex characters)
      expect(() => decrypt('test-key', '0'.repeat(31))).toThrow()
      // Not hex
      expect(() => decrypt('test-key', `${'g'.repeat(32)}abcd`)).toThrow()
      expect(() => decrypt('test-key', 'not-valid-hex')).toThrow()
      // An IV, and then data that is not hex
      expect(() => decrypt('test-key', `${'0'.repeat(32)}invalid-hex`)).toThrow()
      expect(() => decrypt('test-key', '')).toThrow()
    })
  })
})
