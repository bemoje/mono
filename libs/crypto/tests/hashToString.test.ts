import type { TCryptoAlgorithm } from '../src/types/TCryptoAlgorithm'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { hashToString } from '../src/hashToString'

// What hashToString returned when it was built on node crypto
const EXPECTED: { string: string; algorithm: TCryptoAlgorithm; hex: string; base64: string; base64url: string }[] =
  [
    {
      string: 'hello',
      algorithm: 'sha1',
      hex: 'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d',
      base64: 'qvTGHdzF6KLavt4PO0gs2a6pQ00=',
      base64url: 'qvTGHdzF6KLavt4PO0gs2a6pQ00',
    },
    {
      string: 'hello',
      algorithm: 'sha256',
      hex: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
      base64: 'LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=',
      base64url: 'LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ',
    },
    {
      string: 'hello',
      algorithm: 'sha384',
      hex: '59e1748777448c69de6b800d7a33bbfb9ff1b463e44354c3553bcdb9c666fa90125a3c79f90397bdf5f6a13de828684f',
      base64: 'WeF0h3dEjGnea4ANejO7+5/xtGPkQ1TDVTvNucZm+pASWjx5+QOXvfX2oT3oKGhP',
      base64url: 'WeF0h3dEjGnea4ANejO7-5_xtGPkQ1TDVTvNucZm-pASWjx5-QOXvfX2oT3oKGhP',
    },
    {
      string: 'hello',
      algorithm: 'sha512',
      hex: '9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca72323c3d99ba5c11d7c7acc6e14b8c5da0c4663475c2e5c3adef46f73bcdec043',
      base64: 'm3HSJL1i83hdltRq0+o9czGb+8KJDKra4t/3JRlnPKcjI8PZm6XBHXx6zG4UuMXaDEZjR1wuXDre9G9zvN7AQw==',
      base64url: 'm3HSJL1i83hdltRq0-o9czGb-8KJDKra4t_3JRlnPKcjI8PZm6XBHXx6zG4UuMXaDEZjR1wuXDre9G9zvN7AQw',
    },
    {
      string: '',
      algorithm: 'sha1',
      hex: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
      base64: '2jmj7l5rSw0yVb/vlWAYkK/YBwk=',
      base64url: '2jmj7l5rSw0yVb_vlWAYkK_YBwk',
    },
    {
      string: '',
      algorithm: 'sha256',
      hex: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      base64: '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
      base64url: '47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU',
    },
    {
      string: '',
      algorithm: 'sha384',
      hex: '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
      base64: 'OLBgp1GsljhM2TJ+sbHjaiH9txEUvgdDTAzHv2P24donTt6/529l+9Ua0vFImLlb',
      base64url: 'OLBgp1GsljhM2TJ-sbHjaiH9txEUvgdDTAzHv2P24donTt6_529l-9Ua0vFImLlb',
    },
    {
      string: '',
      algorithm: 'sha512',
      hex: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
      base64: 'z4PhNX7vuL3xVChQ1m2AB9Yg5AULVxXcg/SpIdNs6c5H0NE8XYXysP+DGNKHfuwvY7kxvUdBeoGlODJ6+SfaPg==',
      base64url: 'z4PhNX7vuL3xVChQ1m2AB9Yg5AULVxXcg_SpIdNs6c5H0NE8XYXysP-DGNKHfuwvY7kxvUdBeoGlODJ6-SfaPg',
    },
    {
      string: '你好，世界! 👋',
      algorithm: 'sha1',
      hex: 'a07a26c691ead03bf73b68ae1256b8fc24bf8032',
      base64: 'oHomxpHq0Dv3O2iuEla4/CS/gDI=',
      base64url: 'oHomxpHq0Dv3O2iuEla4_CS_gDI',
    },
    {
      string: '你好，世界! 👋',
      algorithm: 'sha256',
      hex: '2fb182b24870e0a4c5a76f61e62ccf1c7b0aad84032e9375ddd485ecf8ef5ef6',
      base64: 'L7GCskhw4KTFp29h5izPHHsKrYQDLpN13dSF7PjvXvY=',
      base64url: 'L7GCskhw4KTFp29h5izPHHsKrYQDLpN13dSF7PjvXvY',
    },
    {
      string: '你好，世界! 👋',
      algorithm: 'sha384',
      hex: '5913b1010e2a74ccd8532dbfafe1f05c295c8db986f84df0424a770cb8330da2fcb0e76727416c27819f7ddd8a546c3f',
      base64: 'WROxAQ4qdMzYUy2/r+HwXClcjbmG+E3wQkp3DLgzDaL8sOdnJ0FsJ4Gffd2KVGw/',
      base64url: 'WROxAQ4qdMzYUy2_r-HwXClcjbmG-E3wQkp3DLgzDaL8sOdnJ0FsJ4Gffd2KVGw_',
    },
    {
      string: '你好，世界! 👋',
      algorithm: 'sha512',
      hex: '2b9f7a9e44e2444817659135ccc368a12816fbf99153492637742966216927a2a8d85b6edd739733e279dcaf48922ded058e5bafef58c906a8fffceb8cffa417',
      base64: 'K596nkTiREgXZZE1zMNooSgW+/mRU0kmN3QpZiFpJ6Ko2Ftu3XOXM+J53K9Iki3tBY5br+9YyQao//zrjP+kFw==',
      base64url: 'K596nkTiREgXZZE1zMNooSgW-_mRU0kmN3QpZiFpJ6Ko2Ftu3XOXM-J53K9Iki3tBY5br-9YyQao__zrjP-kFw',
    },
  ]

describe(hashToString.name, () => {
  it('examples', async () => {
    expect(await hashToString('hello', 'sha256', 'hex')).toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
    )
  })

  it('should give what node crypto gave, for each algorithm and encoding', async () => {
    for (const { string, algorithm, ...encoded } of EXPECTED) {
      for (const [encoding, expected] of Object.entries(encoded)) {
        const result = await hashToString(string, algorithm, encoding as keyof typeof encoded)
        expect(result, `${string} ${algorithm} ${encoding}`).toBe(expected)
      }
    }
  })

  it('should write one character for each byte in latin1 and binary', async () => {
    const expected = ',òMº_°£\u000E&è;*Å¹â\u009E\u001B\u0016\u001E\\\u001F§B^s\u00043b\u0093\u008B\u0098$'
    expect(await hashToString('hello', 'sha256', 'latin1')).toBe(expected)
    expect(await hashToString('hello', 'sha256', 'binary')).toBe(expected)
  })

  it('should hash with sha256 and write base64 by default', async () => {
    expect(await hashToString('hello')).toBe('LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=')
  })

  it('should take the names of Web Crypto too', async () => {
    expect(await hashToString('hello', 'SHA-1', 'hex')).toBe('aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d')
  })

  it('should throw for an encoding that it does not write', async () => {
    await expect(hashToString('hello', 'sha256', 'utf8' as 'hex')).rejects.toThrow(
      'Cannot write a hash in utf8: the encodings are hex, base64, base64url, latin1 and binary'
    )
    await expect(hashToString('hello', 'sha256', 'toString' as 'hex')).rejects.toThrow(
      'Cannot write a hash in toString'
    )
  })

  it('should take a string, an algorithm and an encoding, and promise a string', () => {
    type Encoding = 'hex' | 'base64' | 'base64url' | 'latin1' | 'binary'
    expectTypeOf(hashToString).parameters.toEqualTypeOf<
      [string: string, algorithm?: TCryptoAlgorithm, encoding?: Encoding]
    >()
    expectTypeOf(hashToString).returns.resolves.toEqualTypeOf<string>()
  })
})
