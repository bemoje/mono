import type { CommonKeys } from '../../src/types/CommonKeys'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('CommonKeys', () => {
  it('should be the keys that every object has', () => {
    expectTypeOf<CommonKeys<[{ a: 1; b: 2 }, { a: 1; c: 3 }]>>().toEqualTypeOf<'a'[]>()
    expectTypeOf<CommonKeys<({ a: 1; b: 2 } | { b: 2; c: 3 })[]>>().toEqualTypeOf<'b'[]>()
    expectTypeOf<CommonKeys<{ a: 1; b: 2 }[]>>().toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should be the keys of each array of a union', () => {
    expectTypeOf<CommonKeys<{ a: 1; b: 2 }[] | { b: 2; c: 3 }[]>>().toEqualTypeOf<('a' | 'b')[] | ('b' | 'c')[]>()
  })

  it('should take a readonly array and tuple', () => {
    expectTypeOf<CommonKeys<readonly { a: 1 }[]>>().toEqualTypeOf<'a'[]>()
    expectTypeOf<CommonKeys<readonly [{ a: 1; b: 2 }, { b: 2 }]>>().toEqualTypeOf<'b'[]>()
  })

  it('should be a number key as its string, and leave out a symbol key', () => {
    expectTypeOf<CommonKeys<{ 1: 'one'; a: 'x'; [symbol]: 'y' }[]>>().toEqualTypeOf<('1' | 'a')[]>()
  })

  it('should hold an optional and a readonly key', () => {
    expectTypeOf<CommonKeys<{ a?: 1; readonly b: 2 }[]>>().toEqualTypeOf<('a' | 'b')[]>()
    expectTypeOf<CommonKeys<[{ a?: 1; b: 2 }, { a: 1 }]>>().toEqualTypeOf<'a'[]>()
    expectTypeOf<CommonKeys<{ a?: any }[]>>().toEqualTypeOf<'a'[]>()
  })

  it('should leave out the undefined that TypeScript adds to an object of a literal that lacks a key', () => {
    const _objects = [
      { a: 1, b: 2, d: 4 },
      { a: 1, b: 2, c: 3 },
    ]
    expectTypeOf<CommonKeys<typeof _objects>>().toEqualTypeOf<('a' | 'b')[]>()
    expectTypeOf<CommonKeys<{ a: undefined }[]>>().toEqualTypeOf<'a'[]>()
  })

  it('should be the known key of a record and an object', () => {
    expectTypeOf<CommonKeys<(Record<string, 1> | { a: 1 })[]>>().toEqualTypeOf<'a'[]>()
    expectTypeOf<CommonKeys<Record<number, 1>[]>>().toEqualTypeOf<`${number}`[]>()
  })

  it('should be string[] where no common key is known', () => {
    expectTypeOf<CommonKeys<[{ a: 1 }, { b: 2 }]>>().toEqualTypeOf<string[]>()
    expectTypeOf<CommonKeys<[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<CommonKeys<never[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<CommonKeys<object[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<CommonKeys<any[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<CommonKeys<any>>().toEqualTypeOf<string[]>()
  })

  it('should refuse what is no array of objects', () => {
    // @ts-expect-error an object
    expectTypeOf<CommonKeys<{ a: 1 }>>()
    // @ts-expect-error unknown values
    expectTypeOf<CommonKeys<unknown[]>>()
  })
})
