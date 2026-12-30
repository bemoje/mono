import type { Comparator } from '../../src/types/Comparator'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('Comparator', () => {
  it('should compare two values', () => {
    expectTypeOf<Comparator<string>>().toEqualTypeOf<(a: string, b: string) => number>()
    expectTypeOf<Comparator<1 | 2>>().parameters.toEqualTypeOf<[a: 1 | 2, b: 1 | 2]>()
    expectTypeOf<Comparator<number[]>>().parameters.toEqualTypeOf<[a: number[], b: number[]]>()
  })

  it('should fit Array.prototype.sort', () => {
    const descending: Comparator<number> = (a, b) => {
      return b - a
    }
    expect([1, 3, 2].sort(descending)).toEqual([3, 2, 1])
    expect([1, 3, 2].toSorted(descending)).toEqual([3, 2, 1])
    // @ts-expect-error a comparator of numbers for strings
    expect(['b', 'a'].toSorted(descending)).toHaveLength(2)
  })

  it('should be any function of two for any, and of never for never', () => {
    expectTypeOf<Comparator<any>>().toEqualTypeOf<(a: any, b: any) => number>()
    expectTypeOf<Comparator<never>>().parameters.toEqualTypeOf<[a: never, b: never]>()
    expectTypeOf<Comparator<unknown>>().toExtend<Comparator<string>>()
  })

  it('should refuse a function that returns no number', () => {
    expectTypeOf<(a: string, b: string) => boolean>().not.toExtend<Comparator<string>>()
  })
})
