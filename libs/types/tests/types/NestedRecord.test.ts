import type { NestedArray } from '../../src/types/NestedArray'
import type { NestedRecord } from '../../src/types/NestedRecord'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('NestedRecord', () => {
  it('should take values and objects of them, to any depth', () => {
    expectTypeOf<Record<never, never>>().toExtend<NestedRecord<number>>()
    expectTypeOf<{ a: 1; b: { c: 2; d: { e: 3 } } }>().toExtend<NestedRecord<number>>()
    expectTypeOf<Record<string, number>>().toExtend<NestedRecord<number>>()
  })

  it('should take an optional, a readonly, a number and a symbol key', () => {
    expectTypeOf<{ a?: 1; readonly b: { 1: 2 }; [symbol]: 3 }>().toExtend<NestedRecord<number>>()
  })

  it('should refuse a value of another type at any depth', () => {
    expectTypeOf<{ a: 'x' }>().not.toExtend<NestedRecord<number>>()
    expectTypeOf<{ a: 1; b: { c: 'x' } }>().not.toExtend<NestedRecord<number>>()
    expectTypeOf<{ [symbol]: 'x' }>().not.toExtend<NestedRecord<number>>()
  })

  it('should refuse an array, also where its keys fit', () => {
    expectTypeOf<number[]>().not.toExtend<NestedRecord<number>>()
    expectTypeOf<number[]>().not.toExtend<NestedRecord<number, 'length'>>()
    expectTypeOf<number[]>().not.toExtend<NestedRecord<number, number>>()
    expectTypeOf<[1]>().not.toExtend<NestedRecord<number, 0>>()
    expectTypeOf<{ a: number[] }>().not.toExtend<NestedRecord<number>>()
    expectTypeOf<[1]>().not.toExtend<NestedRecord<any>>()
  })

  it('should refuse another iterable and a function', () => {
    expectTypeOf<Map<string, 1>>().not.toExtend<NestedRecord<number, 'size'>>()
    expectTypeOf<string>().not.toExtend<NestedRecord<number, 'length'>>()
    expectTypeOf<() => 1>().not.toExtend<NestedRecord<number>>()
  })

  it('should take an array as a value where the values are arrays', () => {
    expectTypeOf<{ a: number[]; b: { c: [1] } }>().toExtend<NestedRecord<number[]>>()
    expectTypeOf<{ a: [1, [2]] }>().toExtend<NestedRecord<NestedArray<number>>>()
  })

  it('should take only the given keys', () => {
    const nested: NestedRecord<number, 'a' | 'b'> = { a: 1, b: { a: 2 } }
    expectTypeOf(nested.a).toEqualTypeOf<number | NestedRecord<number, 'a' | 'b'> | undefined>()
    // @ts-expect-error another key
    const _other: NestedRecord<number, 'a'> = { c: 1 }
  })

  it('should hold anything for any, and only objects for never', () => {
    expectTypeOf<{ a: 'x'; b: [1] }>().toExtend<NestedRecord<any>>()
    expectTypeOf<{ a: { b: Record<never, never> } }>().toExtend<NestedRecord<never>>()
    expectTypeOf<{ a: 1 }>().not.toExtend<NestedRecord<never>>()
  })
})
