import { decrypt } from '../src/decrypt'
import { describe } from 'vitest'
import { encrypt } from '../src/encrypt'
import { expect } from 'vitest'
import { it } from 'vitest'

// What encrypt() returned before it sealed its data: AES-256-CBC, the IV and the data in hex, with no "gcm:" in front
const LEGACY = {
  hello: 'a17186277907a6460a01db531df3999e6526480baed329d7e1e4e4c726379118',
  unicode: '41366ef83ffaf838540aaef58fb93abff19e5a52cdc5e90ac7fef238d95fc541428d2642749696fff6918717bbb8836c',
  empty: '178beb82eadfe6b3559aa81d838e0401557c5267c8dff5b05748ab72ff8b344e',
} as const

// What encrypt() returned when it was built on node's crypto module, so that what it encrypted then is decrypted now
const SEALED = {
  ascii: {
    key: 'secret-key-123',
    text: 'Hello, World!',
    encrypted:
      'gcm:0fc46d3024818883db6c1aa69b9c805c78d18994a5eaa77e25c135f9754c761eb1413ad067332fcd1798197442ef05ce2e4d1c6b1325c51f54',
  },
  unicode: {
    key: 'key123',
    text: '你好，世界! 👋',
    encrypted:
      'gcm:b54a6939a6c7619eb4bb79157732a61ebeff362a1f20c4ffd805ade559545b62fd012b81694535b88468fe7a1d09a8c6af2c3f29ec097e458f403e5ed6d97d8328',
  },
  empty: {
    key: 'key123',
    text: '',
    encrypted: 'gcm:d09d4b49f94f725684f04c7433061fd7e47b77f225d895bfe556e854f56e0a910b78fc190a5c4dff12874ac8',
  },
  long: {
    key: 'test-key-123',
    text: 'The quick brown fox jumps over the lazy dog. '.repeat(10),
    encrypted:
      'gcm:216273b66415c0e8cca3751db1f6f22d0349f02967a7a61e860dc7db6aa44b6236c8e291fc4f3baf8e562a866fc657a7ccd9360618f97a1cf06878ac83a7d4667aa3fb69554eb51f24b17d321a10445ba52e59b2d8b4ea69451eae23c8d1003417a1a4f2fdf7e3b5b68d702a1117e188ff203cb78ee0eb4dfffe49873234da4c326e496a8d7b1ec32595d027d2355a7d0ab536a568a0d24d69d8ba342af0e1cf50d960ac2689d2cfc04a827a87f6031ba809c15ca4b82b0fde49f8d9bc7eb076f26158558c6c889a846543f3f1f4c47806ed28f2ccc9619f3fc3c05013280dfa363794ce462d2fc9aa0c7fbbdbd8c86705d25ac11d3c584a4b28cc8ae44e513dfd804c20466bde23d0adbd7eb3c045c2e39bc79e3bb22598e6921f6d29bf8b3fd47bc74e2fc535372cc2a4e60468f834ca1f7cb5c20ad8384f8e37f8daef106da7d87891afc1b67fd6e5b5919423c2f6bcdab29bddb0581b040740c812e753782091729d6061d66a513a29f1bb5967089fee611d3a7530c66ac652d09e0b3bbbea32bcadb6a0e756ee0ccfa0b6456e373aa0ebabe26b2676d95df4a5c98e40a42a6ee6ff6c4cf7ceb1dbc6f110d887d7a22ea71faa49c3a2b6e49e97c561e767fe4b2434ef6881ffebe5f9dec39901d1d9cc87ae76c6213bcf930cce47c829e2aa9bf45764f6df6fd8ad9aa680d0',
  },
  emptyKey: {
    key: '',
    text: 'text under an empty key',
    encrypted:
      'gcm:fc4be35b5d3da36fe55c751f0ab41de9c02212fd57bcb001e2fcf54cf78eafeb0f9399f4128d68fe942504bf90f6fd7ec93db7823b40a16963c3aa024a1b451b634576',
  },
} as const

const WRONG_KEY_OR_CHANGED = 'Could not decrypt: the key is wrong, or the data was changed'
const NOT_ENCRYPTED = 'Could not decrypt: this is not something that encrypt() returned'

describe(decrypt.name, () => {
  it('examples', async () => {
    const encrypted = await encrypt('secret-key-123', 'Hello, World!')
    expect(await decrypt('secret-key-123', encrypted)).toBe('Hello, World!')
  })

  it('should decrypt what encrypt() returned when it was built on node crypto', async () => {
    for (const [name, { key, text, encrypted }] of Object.entries(SEALED)) {
      expect(await decrypt(key, encrypted), name).toBe(text)
    }
  })

  it('should decrypt data encrypted with encrypt function', async () => {
    const testCases = [
      'simple text',
      'text with spaces and symbols!@#$%',
      '你好，世界! 👋',
      '',
      'a'.repeat(1000), // long string
    ]
    for (const message of testCases) {
      expect(await decrypt('test-key-123', await encrypt('test-key-123', message))).toBe(message)
    }
  })

  it('should handle different key types', async () => {
    for (const key of ['short', 'very-long-key-with-many-characters', '123456789', 'key with spaces', '', '🔑']) {
      expect(await decrypt(key, await encrypt(key, 'test message'))).toBe('test message')
    }
  })

  it('should throw on incorrect key', async () => {
    const encrypted = await encrypt('correct-key', 'secret message')
    await expect(decrypt('wrong-key', encrypted)).rejects.toThrow(WRONG_KEY_OR_CHANGED)
    await expect(decrypt('wrong-key', SEALED.ascii.encrypted)).rejects.toThrow(WRONG_KEY_OR_CHANGED)
  })

  it('should throw when any part of what encrypt() returned was changed', async () => {
    // Three blocks of text, so that a change in the first block of the data is far from its end
    const encrypted = await encrypt('key', 'a message that is longer than two blocks')
    const withOtherDigitAt = (index: number) => {
      return encrypted.slice(0, index) + (encrypted[index] === '0' ? '1' : '0') + encrypted.slice(index + 1)
    }
    const parts = { salt: 4, iv: 36, tag: 60, firstByteOfData: 92, lastByteOfData: encrypted.length - 1 }
    for (const [part, index] of Object.entries(parts)) {
      await expect(decrypt('key', withOtherDigitAt(index)), part).rejects.toThrow(WRONG_KEY_OR_CHANGED)
    }
    // Data cut off, or with more after it
    await expect(decrypt('key', encrypted.slice(0, -2))).rejects.toThrow(WRONG_KEY_OR_CHANGED)
    await expect(decrypt('key', `${encrypted}00`)).rejects.toThrow(WRONG_KEY_OR_CHANGED)
  })

  it('should throw on what encrypt() cannot have returned', async () => {
    // Nothing after "gcm:", too short for a salt, an IV and a tag, not hex, half a byte
    await expect(decrypt('key', 'gcm:')).rejects.toThrow(NOT_ENCRYPTED)
    await expect(decrypt('key', `gcm:${'0'.repeat(86)}`)).rejects.toThrow(NOT_ENCRYPTED)
    await expect(decrypt('key', `gcm:${'0'.repeat(88)}xy`)).rejects.toThrow(NOT_ENCRYPTED)
    await expect(decrypt('key', `gcm:${'0'.repeat(89)}`)).rejects.toThrow(NOT_ENCRYPTED)
  })

  it('should take the hex in upper case too', async () => {
    const encrypted = await encrypt('key', 'text')
    expect(await decrypt('key', `gcm:${encrypted.slice(4).toUpperCase()}`)).toBe('text')
    expect(await decrypt(SEALED.ascii.key, `gcm:${SEALED.ascii.encrypted.slice(4).toUpperCase()}`)).toBe(
      SEALED.ascii.text
    )
  })

  describe('what encrypt() returned before it sealed its data', () => {
    it('should still decrypt it', async () => {
      expect(await decrypt('secret-key-123', LEGACY.hello)).toBe('Hello, World!')
      expect(await decrypt('key123', LEGACY.unicode)).toBe('你好，世界! 👋')
      expect(await decrypt('key123', LEGACY.empty)).toBe('')
      expect(await decrypt('key123', LEGACY.unicode.toUpperCase())).toBe('你好，世界! 👋')
    })

    it('should throw on incorrect key, when the wrong key is noticed', async () => {
      await expect(decrypt('wrong-key', LEGACY.hello)).rejects.toThrow(WRONG_KEY_OR_CHANGED)
    })

    it('should throw on malformed data', async () => {
      // Too short (the IV is 32 hex characters)
      await expect(decrypt('test-key', '0'.repeat(31))).rejects.toThrow(NOT_ENCRYPTED)
      // Not hex
      await expect(decrypt('test-key', `${'g'.repeat(32)}abcd`)).rejects.toThrow(NOT_ENCRYPTED)
      await expect(decrypt('test-key', 'not-valid-hex')).rejects.toThrow(NOT_ENCRYPTED)
      // An IV, and then data that is not hex
      await expect(decrypt('test-key', `${'0'.repeat(32)}invalid-hex`)).rejects.toThrow(NOT_ENCRYPTED)
      await expect(decrypt('test-key', '')).rejects.toThrow(NOT_ENCRYPTED)
      // An IV and no data, or data that is not whole blocks of 16 bytes
      await expect(decrypt('test-key', '0'.repeat(32))).rejects.toThrow(NOT_ENCRYPTED)
      await expect(decrypt('test-key', LEGACY.hello.slice(0, -2))).rejects.toThrow(NOT_ENCRYPTED)
    })
  })
})
