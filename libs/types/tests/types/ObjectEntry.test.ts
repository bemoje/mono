import type { ObjectEntry } from '../../src/types/ObjectEntry'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('ObjectEntry', () => {
  it('should be each string key with the value it has', () => {
    expectTypeOf<ObjectEntry<{ a: string; b: number }>>().toEqualTypeOf<['a', string] | ['b', number]>()
    expectTypeOf<ObjectEntry<Record<never, never>>>().toBeNever()
  })

  it('should let the key narrow the value', () => {
    const lengthOf = (entry: ObjectEntry<{ a: string; b: number }>): number => {
      const [key, value] = entry
      if (key === 'a') {
        expectTypeOf(value).toEqualTypeOf<string>()
        return value.length
      }
      expectTypeOf(value).toEqualTypeOf<number>()
      return value
    }
    expect(lengthOf(['a', 'xy'])).toBe(2)
    expect(lengthOf(['b', 5])).toBe(5)
    expectTypeOf<['a', number]>().not.toExtend<ObjectEntry<{ a: string; b?: number }>>()
  })

  it('should hold a number key as its string', () => {
    expectTypeOf<ObjectEntry<{ 1: 'one'; 2: 'two' }>>().toEqualTypeOf<['1', 'one'] | ['2', 'two']>()
  })

  it('should leave out a symbol key', () => {
    expectTypeOf<ObjectEntry<{ a: string; [symbol]: number }>>().toEqualTypeOf<['a', string]>()
    expectTypeOf<ObjectEntry<Record<symbol, number>>>().toBeNever()
  })

  it('should hold undefined for an optional key, which may be there with it', () => {
    expectTypeOf<ObjectEntry<{ a: string; b?: number }>>().toEqualTypeOf<
      ['a', string] | ['b', number | undefined]
    >()
    expectTypeOf<ObjectEntry<{ readonly a: string }>>().toEqualTypeOf<['a', string]>()
  })

  it('should be the pairs of each member of a union', () => {
    expectTypeOf<ObjectEntry<{ a: 1 } | { b: 2 }>>().toEqualTypeOf<['a', 1] | ['b', 2]>()
    expectTypeOf<ObjectEntry<{ k: 'x'; a: 1 } | { k: 'y' }>>().toEqualTypeOf<['k', 'x'] | ['a', 1] | ['k', 'y']>()
  })

  it('should be one pair for a record', () => {
    expectTypeOf<ObjectEntry<Record<string, number>>>().toEqualTypeOf<[string, number]>()
    expectTypeOf<ObjectEntry<Record<number, string>>>().toEqualTypeOf<[`${number}`, string]>()
  })

  it('should be a pair of any for any, and never for what has no known key', () => {
    expectTypeOf<ObjectEntry<any>>().toEqualTypeOf<[string, any]>()
    expectTypeOf<ObjectEntry<never>>().toBeNever()
    expectTypeOf<ObjectEntry<unknown>>().toBeNever()
    expectTypeOf<ObjectEntry<object>>().toBeNever()
  })

  it('should hold the methods too for an array and a tuple, which are no plain object', () => {
    expectTypeOf<['length', number] | [`${number}`, string]>().toExtend<ObjectEntry<string[]>>()
    expectTypeOf<['0', string] | ['1', number]>().toExtend<ObjectEntry<[string, number]>>()
  })

  it('should have a key that is usable as a string in a generic function', () => {
    const lengthOf = <T extends object>([key]: ObjectEntry<T>): number => {
      return key.length
    }
    expectTypeOf(lengthOf<{ a: 1 }>).parameters.toEqualTypeOf<[['a', 1]]>()
  })
})
