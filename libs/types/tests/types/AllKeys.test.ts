import type { AllKeys } from '../../src/types/AllKeys'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('AllKeys', () => {
  it('should be the keys that any object has', () => {
    expectTypeOf<AllKeys<[{ a: 1; b: 2 }, { a: 1; c: 3 }]>>().toEqualTypeOf<('a' | 'b' | 'c')[]>()
    expectTypeOf<AllKeys<({ a: 1 } | { b: 2 })[]>>().toEqualTypeOf<('a' | 'b')[]>()
    expectTypeOf<AllKeys<{ a: 1 }[] | { b: 2 }[]>>().toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should take a readonly array and tuple', () => {
    expectTypeOf<AllKeys<readonly { a: 1 }[]>>().toEqualTypeOf<'a'[]>()
    expectTypeOf<AllKeys<readonly [{ a: 1 }, { b: 2 }]>>().toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should be a number key as its string, and leave out a symbol key', () => {
    expectTypeOf<AllKeys<{ 1: 'one'; a: 'x'; [symbol]: 'y' }[]>>().toEqualTypeOf<('1' | 'a')[]>()
  })

  it('should hold an optional and a readonly key', () => {
    expectTypeOf<AllKeys<{ a?: 1; readonly b: 2 }[]>>().toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should be any key of a record, as a string', () => {
    expectTypeOf<AllKeys<(Record<string, 1> | { a: 1 })[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<AllKeys<Record<number, 1>[]>>().toEqualTypeOf<`${number}`[]>()
  })

  it('should be string[] where no key is known', () => {
    expectTypeOf<AllKeys<[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<AllKeys<never[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<AllKeys<object[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<AllKeys<any[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<AllKeys<any>>().toEqualTypeOf<string[]>()
  })

  it('should refuse what is no array of objects', () => {
    // @ts-expect-error an object
    expectTypeOf<AllKeys<{ a: 1 }>>()
    // @ts-expect-error unknown values
    expectTypeOf<AllKeys<unknown[]>>()
  })
})
