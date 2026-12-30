import type { NestedArray } from '../../src/types/NestedArray'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('NestedArray', () => {
  it('should take values and arrays of them, to any depth', () => {
    expectTypeOf<[]>().toExtend<NestedArray<number>>()
    expectTypeOf<number[]>().toExtend<NestedArray<number>>()
    expectTypeOf<[1, [2, [3, [4]]], number[][]]>().toExtend<NestedArray<number>>()
  })

  it('should refuse a value of another type at any depth', () => {
    expectTypeOf<string[]>().not.toExtend<NestedArray<number>>()
    expectTypeOf<[1, [2, ['x']]]>().not.toExtend<NestedArray<number>>()
    expectTypeOf<[1, undefined]>().not.toExtend<NestedArray<number>>()
  })

  it('should refuse an object, and what is no array', () => {
    expectTypeOf<[{ a: 1 }]>().not.toExtend<NestedArray<number>>()
    expectTypeOf<{ a: 1 }>().not.toExtend<NestedArray<number>>()
    expectTypeOf<number>().not.toExtend<NestedArray<number>>()
  })

  it('should refuse a readonly array, as it can be changed', () => {
    expectTypeOf<readonly number[]>().not.toExtend<NestedArray<number>>()
  })

  it('should take each member of a union as a value', () => {
    expectTypeOf<['a', [1, ['b']]]>().toExtend<NestedArray<string | number>>()
  })

  it('should give a value or an array of them for an element', () => {
    expectTypeOf<NestedArray<number>[number]>().toEqualTypeOf<number | NestedArray<number>>()
  })

  it('should hold anything for any and unknown, and only arrays for never', () => {
    expectTypeOf<['a', { b: 1 }]>().toExtend<NestedArray<any>>()
    expectTypeOf<['a', { b: 1 }]>().toExtend<NestedArray<unknown>>()
    expectTypeOf<[[], [[]]]>().toExtend<NestedArray<never>>()
    expectTypeOf<[1]>().not.toExtend<NestedArray<never>>()
  })
})
