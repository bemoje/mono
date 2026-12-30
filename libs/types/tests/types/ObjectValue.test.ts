import type { ObjectValue } from '../../src/types/ObjectValue'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('ObjectValue', () => {
  it('should be the value of each string key', () => {
    expectTypeOf<ObjectValue<{ a: string; b: number }>>().toEqualTypeOf<string | number>()
    expectTypeOf<ObjectValue<Record<never, never>>>().toBeNever()
  })

  it('should hold the value of a number key', () => {
    expectTypeOf<ObjectValue<{ 1: 'one'; 2: 'two' }>>().toEqualTypeOf<'one' | 'two'>()
  })

  it('should leave out the value of a symbol key', () => {
    expectTypeOf<ObjectValue<{ a: string; [symbol]: number }>>().toEqualTypeOf<string>()
    expectTypeOf<ObjectValue<{ [symbol]: number }>>().toBeNever()
    expectTypeOf<ObjectValue<Record<symbol, number>>>().toBeNever()
    expectTypeOf<ObjectValue<{ a: string } | Record<symbol, number>>>().toEqualTypeOf<string>()
  })

  it('should hold undefined for an optional key, which may be there with it', () => {
    expectTypeOf<ObjectValue<{ a: string; b?: number }>>().toEqualTypeOf<string | number | undefined>()
    expectTypeOf<ObjectValue<{ readonly a: string }>>().toEqualTypeOf<string>()
  })

  it('should be the values of each member of a union', () => {
    expectTypeOf<ObjectValue<{ a: 1 } | { b: 2 }>>().toEqualTypeOf<1 | 2>()
  })

  it('should be the value of a record', () => {
    expectTypeOf<ObjectValue<Record<string, number>>>().toEqualTypeOf<number>()
    expectTypeOf<ObjectValue<Record<number, string>>>().toEqualTypeOf<string>()
    expectTypeOf<ObjectValue<Record<`x${string}`, number>>>().toEqualTypeOf<number>()
  })

  it('should be any for any, and never for what has no known key', () => {
    expectTypeOf<ObjectValue<any>>().toBeAny()
    expectTypeOf<ObjectValue<never>>().toBeNever()
    expectTypeOf<ObjectValue<unknown>>().toBeNever()
    expectTypeOf<ObjectValue<object>>().toBeNever()
  })

  it('should hold the methods too for an array and a tuple, which are no plain object', () => {
    expectTypeOf<string | string[]['map']>().toExtend<ObjectValue<string[]>>()
    expectTypeOf<string | number | [string, number]['map']>().toExtend<ObjectValue<[string, number]>>()
  })
})
