import type { ObjectKey } from '../../src/types/ObjectKey'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('ObjectKey', () => {
  it('should be each string key', () => {
    expectTypeOf<ObjectKey<{ a: string; b: number }>>().toEqualTypeOf<'a' | 'b'>()
    expectTypeOf<ObjectKey<Record<never, never>>>().toBeNever()
  })

  it('should be a number key as its string', () => {
    expectTypeOf<ObjectKey<{ 1: 'one'; 2: 'two' }>>().toEqualTypeOf<'1' | '2'>()
    expectTypeOf<ObjectKey<{ 1: 'one'; a: 'x' }>>().toEqualTypeOf<'1' | 'a'>()
  })

  it('should leave out a symbol key', () => {
    expectTypeOf<ObjectKey<{ a: string; [symbol]: number }>>().toEqualTypeOf<'a'>()
    expectTypeOf<ObjectKey<Record<symbol, number>>>().toBeNever()
  })

  it('should hold an optional and a readonly key', () => {
    expectTypeOf<ObjectKey<{ a?: string; readonly b: number }>>().toEqualTypeOf<'a' | 'b'>()
  })

  it('should be the keys of each member of a union', () => {
    expectTypeOf<ObjectKey<{ a: 1 } | { b: 2 }>>().toEqualTypeOf<'a' | 'b'>()
  })

  it('should be any key of a record, as a string', () => {
    expectTypeOf<ObjectKey<Record<string, number>>>().toEqualTypeOf<string>()
    expectTypeOf<ObjectKey<Record<number, string>>>().toEqualTypeOf<`${number}`>()
    expectTypeOf<ObjectKey<Record<`x${string}`, 1>>>().toEqualTypeOf<`x${string}`>()
  })

  it('should be a string for any, and never for what has no known key', () => {
    expectTypeOf<ObjectKey<any>>().toEqualTypeOf<string>()
    expectTypeOf<ObjectKey<never>>().toBeNever()
    expectTypeOf<ObjectKey<unknown>>().toBeNever()
    expectTypeOf<ObjectKey<object>>().toBeNever()
  })

  it('should hold the names of the methods too for an array and a tuple, which are no plain object', () => {
    expectTypeOf<`${number}` | 'length' | 'map'>().toExtend<ObjectKey<string[]>>()
    expectTypeOf<'0' | 'length' | 'map'>().toExtend<ObjectKey<[string, number]>>()
  })

  it('should be usable as a string in a generic function', () => {
    const lengthOf = <T extends object>(key: ObjectKey<T>): number => {
      return key.length
    }
    expectTypeOf(lengthOf<{ a: 1 }>).parameters.toEqualTypeOf<['a']>()
  })
})
