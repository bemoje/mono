import { decrypt } from '../src/decrypt'
import { describe } from 'vitest'
import { encrypt } from '../src/encrypt'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(encrypt.name, () => {
  it('examples', async () => {
    const encrypted = await encrypt('secret-key-123', 'Hello, World!')
    expect(await decrypt('secret-key-123', encrypted)).toBe('Hello, World!')
  })

  it('should give "gcm:" and then, in hex, the salt, the IV, the tag and the data', async () => {
    const encrypted = await encrypt('key123', 'test')
    expect(encrypted).toMatch(/^gcm:[\da-f]+$/)
    // 16 bytes of salt, 12 of IV, 16 of tag, and as many of data as the text has
    expect(encrypted).toHaveLength(4 + 2 * (16 + 12 + 16 + 4))
    // As many bytes of data as the text has in UTF-8
    expect(await encrypt('key123', '你好')).toHaveLength(4 + 2 * (16 + 12 + 16 + 6))
  })

  it('should encrypt differently each time, with a salt and an IV of its own', async () => {
    const enc1 = await encrypt('key123', 'test')
    const enc2 = await encrypt('key123', 'test')
    expect(enc1).not.toBe(enc2)
    // Neither the salt (the first 32 characters after "gcm:") nor the IV (the next 24) is the same twice
    expect(enc1.slice(4, 36)).not.toBe(enc2.slice(4, 36))
    expect(enc1.slice(36, 60)).not.toBe(enc2.slice(36, 60))
    expect(await decrypt('key123', enc1)).toBe('test')
    expect(await decrypt('key123', enc2)).toBe('test')
  })

  it('should handle empty strings', async () => {
    expect(await decrypt('key123', await encrypt('key123', ''))).toBe('')
  })

  it('should handle unicode strings', async () => {
    const message = '你好，世界! 👋'
    expect(await decrypt('key123', await encrypt('key123', message))).toBe(message)
  })

  it('should throw on incorrect key for decryption', async () => {
    const encrypted = await encrypt('key1', 'secret')
    await expect(decrypt('key2', encrypted)).rejects.toThrow(
      'Could not decrypt: the key is wrong, or the data was changed'
    )
  })
})
