import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { camelCaseKeys } from '../src/camelCaseKeys'

describe(camelCaseKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(camelCaseKeys({ 'one two': 'str', 'n': 5 }), { oneTwo: 'str', n: 5 })
    }).not.toThrow()
  })

  it('should write spaces, dots, dashes and underscores as camel case, each value keeping its type', () => {
    const result = camelCaseKeys({
      'Berth length': 12,
      'Pier': 'A',
      'Member no.': true,
      'postal-code': null,
      '_id': 1n,
      '__type__name': [1],
      "owner's name": 'B',
      'price [DKK]': 2,
      '  padded  ': 3,
    })
    expect(result).toStrictEqual({
      berthLength: 12,
      pier: 'A',
      memberNo: true,
      postalCode: null,
      id: 1n,
      typeName: [1],
      ownerSName: 'B',
      priceDkk: 2,
      padded: 3,
    })
    expectTypeOf(result).toEqualTypeOf<{
      berthLength: number
      pier: string
      memberNo: boolean
      postalCode: null
      id: bigint
      typeName: number[]
      ownerSName: string
      priceDkk: number
      padded: number
    }>()
  })

  it('should start a new word at a digit and after it', () => {
    const result = camelCaseKeys({ '2nd place': 1, 'line 2': 2, 'p2p network': 3, '1st': 4, '42': 5 })
    expect(result).toStrictEqual({ '2NdPlace': 1, 'line2': 2, 'p2PNetwork': 3, '1St': 4, '42': 5 })
    expectTypeOf(result).toEqualTypeOf<{
      '2NdPlace': number
      'line2': number
      'p2PNetwork': number
      '1St': number
      '42': number
    }>()
  })

  it('should lower the capitals of a run of them, and keep camel case', () => {
    const result = camelCaseKeys({
      'ID': 1,
      'userID': 2,
      'XMLHttp request': 3,
      'fooBAR': 4,
      'ABC2def': 5,
      'IDs': 6,
      'berthLength': 7,
      'BoatName': 8,
    })
    expect(result).toStrictEqual({
      id: 1,
      userId: 2,
      xmlHttpRequest: 3,
      fooBar: 4,
      abc2Def: 5,
      iDs: 6,
      berthLength: 7,
      boatName: 8,
    })
    expectTypeOf(result).toEqualTypeOf<{
      id: number
      userId: number
      xmlHttpRequest: number
      fooBar: number
      abc2Def: number
      iDs: number
      berthLength: number
      boatName: number
    }>()
  })

  it('should give, for each example key of CamelCase of type-fest and of the camelcase package, the key that its type says', () => {
    // node_modules/type-fest/source/camel-case.d.ts
    expectKey('foo-bar', 'fooBar')
    expectKey('foo-BAR-baz', 'fooBarBaz')
    expectKey('p2p_network', 'p2PNetwork')
    expectKey('foo-bar:BAZ', 'fooBarBaz')
    expectKey('foo-bar:baz', 'fooBarBaz')
    expectKey('_foo_bar', 'fooBar')
    expectKey('dry-run', 'dryRun')
    expectKey('full_family_name', 'fullFamilyName')
    expectKey('foo', 'foo')
    expectKey('BAR', 'bar')
    expectKey('QUZ_QUX', 'quzQux')
    expectKey('OTHER-FIELD', 'otherField')
    expectKey('_id', 'id')
    expectKey('__typename', 'typename')
    expectKey('FOO_BAR', 'fooBar')
    // node_modules/camelcase/index.d.ts
    expectKey('foo_bar', 'fooBar')
    expectKey('Foo-Bar', 'fooBar')
    expectKey('розовый_пушистый_единорог', 'розовыйПушистыйЕдинорог')
    expectKey('foo bar', 'fooBar')
    expectKey('--foo-bar', 'fooBar')
    expectKey('foo-BAR', 'fooBar')
    expectKey('foo2bar', 'foo2Bar')
    expectKey('Textures_3d', 'textures3D')
    expectKey('Textures_3D', 'textures3D')
    expectKey('foo_2_bar', 'foo2Bar')
    expectKey('b2b_registration', 'b2BRegistration')
    expectKey('1a', '1A')
    expectKey('1a.', '1A')
    expectKey('lorem-ipsum', 'loremIpsum')
    expectKey('__foo__', 'foo')
    expectKey('--bar', 'bar')
  })

  it('should keep non-ASCII letters', () => {
    const result = camelCaseKeys({ 'Båd længde': 1, 'Størrelse': 2, 'Æble-Øl': 3 })
    expect(result).toStrictEqual({ bådLængde: 1, størrelse: 2, æbleØl: 3 })
    expectTypeOf(result).toEqualTypeOf<{ bådLængde: number; størrelse: number; æbleØl: number }>()
  })

  it('should keep an empty key', () => {
    const result = camelCaseKeys({ '': 1 })
    expect(result).toStrictEqual({ '': 1 })
    expectTypeOf(result).toEqualTypeOf<{ '': number }>()
  })

  it('should give the value of the last of the keys that become the same, typed as either', () => {
    const result = camelCaseKeys({ 'Member no.': 1, 'member_no': 'b' })
    expect(result).toStrictEqual({ memberNo: 'b' })
    expectTypeOf(result).toEqualTypeOf<{ memberNo: number | string }>()
    expect(camelCaseKeys({ 'member_no': 'b', 'Member no.': 1 })).toStrictEqual({ memberNo: 1 })
  })

  it('should drop a non-ASCII symbol that the type keeps', () => {
    const result = camelCaseKeys({ 'Area m²': 1 })
    expect(result).toStrictEqual({ areaM: 1 })
    expectTypeOf(result).toEqualTypeOf<{ 'areaM²': number }>()
  })

  it('should keep an optional key optional', () => {
    const row: { 'Boat name'?: string } = {}
    const result = camelCaseKeys(row)
    expect(result).toStrictEqual({})
    expectTypeOf(result).toEqualTypeOf<{ boatName?: string }>()
  })

  it('should leave out symbol keys and keys that are not enumerable', () => {
    const obj = Object.defineProperty({ [Symbol('s')]: 1, A: 2 }, 'hidden', { value: 3 })
    expect(Reflect.ownKeys(camelCaseKeys(obj))).toEqual(['a'])
  })

  it('should not change the given object', () => {
    const row = { 'Berth length': 12 }
    const result = camelCaseKeys(row)
    expect(result).not.toBe(row)
    expect(row).toStrictEqual({ 'Berth length': 12 })
  })

  it('should set no prototype for an own __proto__ key', () => {
    const result = camelCaseKeys(JSON.parse('{"__proto__":{"p":1}}') as object)
    expect(result).toStrictEqual({ proto: { p: 1 } })
  })

  it('should throw for an instance of a class', () => {
    expect(() => {
      return camelCaseKeys(new Date())
    }).toThrow(TypeError)
  })

  it('should not compile for a Promise, a Map, an array or another iterable, and throw for all but the Map', () => {
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      camelCaseKeys(Promise.resolve({ a: 1 }))
    }).toThrow('a Promise: await it first')
    // @ts-expect-error a Map
    camelCaseKeys(new Map([['Berth length', 12]]))
    expect(() => {
      // @ts-expect-error an array
      camelCaseKeys([{ 'Berth length': 12 }])
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error a Set
      camelCaseKeys(new Set(['Berth length']))
    }).toThrow(TypeError)
  })
})

/**
 * Fails to compile unless `expected` is the key that the type of `camelCaseKeys` gives for `key`, and fails when run
 * unless it is the key that the function gives.
 */
function expectKey<Key extends string>(
  key: Key,
  expected: keyof ReturnType<typeof camelCaseKeys<Record<Key, number>>>
): void {
  const row = { [key]: 1 } as Record<Key, number>
  expect(Object.keys(camelCaseKeys(row))).toStrictEqual([expected])
}
