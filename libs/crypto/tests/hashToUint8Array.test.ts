import type { TCryptoAlgorithm } from '../src/types/TCryptoAlgorithm'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { hashToUint8Array } from '../src/hashToUint8Array'

// What the lib returned when it was built on node crypto, in hex
const EXPECTED: readonly [string, TCryptoAlgorithm, string][] = [
  ['hello', 'sha1', 'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d'],
  ['hello', 'sha256', '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'],
  [
    'hello',
    'sha384',
    '59e1748777448c69de6b800d7a33bbfb9ff1b463e44354c3553bcdb9c666fa90125a3c79f90397bdf5f6a13de828684f',
  ],
  [
    'hello',
    'sha512',
    '9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca72323c3d99ba5c11d7c7acc6e14b8c5da0c4663475c2e5c3adef46f73bcdec043',
  ],
  ['', 'sha1', 'da39a3ee5e6b4b0d3255bfef95601890afd80709'],
  ['', 'sha256', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  [
    '',
    'sha384',
    '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
  ],
  [
    '',
    'sha512',
    'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
  ],
  ['你好，世界! 👋', 'sha1', 'a07a26c691ead03bf73b68ae1256b8fc24bf8032'],
  ['你好，世界! 👋', 'sha256', '2fb182b24870e0a4c5a76f61e62ccf1c7b0aad84032e9375ddd485ecf8ef5ef6'],
  [
    '你好，世界! 👋',
    'sha384',
    '5913b1010e2a74ccd8532dbfafe1f05c295c8db986f84df0424a770cb8330da2fcb0e76727416c27819f7ddd8a546c3f',
  ],
  [
    '你好，世界! 👋',
    'sha512',
    '2b9f7a9e44e2444817659135ccc368a12816fbf99153492637742966216927a2a8d85b6edd739733e279dcaf48922ded058e5bafef58c906a8fffceb8cffa417',
  ],
]

const bytesOf = (hex: string) => {
  return Array.from(hex.match(/../g) ?? [], (byte) => {
    return Number.parseInt(byte, 16)
  })
}

describe(hashToUint8Array.name, () => {
  it('examples', async () => {
    const result = await hashToUint8Array('hello', 'sha256')
    expect(result).toBeInstanceOf(Uint8Array)
    expect(Array.from(result)).toEqual([
      44, 242, 77, 186, 95, 176, 163, 14, 38, 232, 59, 42, 197, 185, 226, 158, 27, 22, 30, 92, 31, 167, 66, 94,
      115, 4, 51, 98, 147, 139, 152, 36,
    ])
  })

  it('should give the bytes that node crypto gave, for each algorithm', async () => {
    for (const [string, algorithm, hex] of EXPECTED) {
      expect(Array.from(await hashToUint8Array(string, algorithm)), `${string} ${algorithm}`).toEqual(bytesOf(hex))
    }
  })

  it('should take the names of Web Crypto too', async () => {
    const names = { sha1: 'SHA-1', sha256: 'SHA-256', sha384: 'SHA-384', sha512: 'SHA-512' } as const
    for (const [string, algorithm, hex] of EXPECTED) {
      const name = names[algorithm as keyof typeof names]
      expect(Array.from(await hashToUint8Array(string, name)), `${string} ${name}`).toEqual(bytesOf(hex))
    }
  })

  it('should hash with sha256 by default', async () => {
    expect(await hashToUint8Array('hello')).toEqual(await hashToUint8Array('hello', 'sha256'))
  })

  it('should throw for an algorithm that Web Crypto does not have', async () => {
    await expect(hashToUint8Array('hello', 'md5' as TCryptoAlgorithm)).rejects.toThrow(
      'Cannot hash with md5: the algorithms are sha1, sha256, sha384 and sha512 (or SHA-1, SHA-256, SHA-384 and SHA-512)'
    )
    // Not taken from what every object has
    await expect(hashToUint8Array('hello', 'toString' as TCryptoAlgorithm)).rejects.toThrow(
      'Cannot hash with toString'
    )
  })

  it('should take a string and an algorithm, and promise the array', () => {
    expectTypeOf(hashToUint8Array).parameters.toEqualTypeOf<[string: string, algorithm?: TCryptoAlgorithm]>()
    expectTypeOf(hashToUint8Array).returns.resolves.toEqualTypeOf<Uint8Array<ArrayBuffer>>()
  })
})
