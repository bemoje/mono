import type { ReturnsPromise } from '../../src/types/ReturnsPromise'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('ReturnsPromise', () => {
  it('should be true for a function that returns a promise', () => {
    expectTypeOf<ReturnsPromise<() => Promise<string>>>().toEqualTypeOf<true>()
    expectTypeOf<ReturnsPromise<(a: string, ...rest: number[]) => Promise<any>>>().toEqualTypeOf<true>()
    expectTypeOf<ReturnsPromise<() => Promise<1> | Promise<2>>>().toEqualTypeOf<true>()
  })

  it('should be false for a function that returns none', () => {
    expectTypeOf<ReturnsPromise<() => string>>().toEqualTypeOf<false>()
    expectTypeOf<ReturnsPromise<() => void>>().toEqualTypeOf<false>()
    expectTypeOf<ReturnsPromise<() => Promise<1>[]>>().toEqualTypeOf<false>()
  })

  it('should be false for a function that never returns', () => {
    expectTypeOf<ReturnsPromise<() => never>>().toEqualTypeOf<false>()
  })

  it('should be boolean where the result may be a promise', () => {
    expectTypeOf<ReturnsPromise<typeof JSON.parse>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<() => unknown>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<() => object>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<() => PromiseLike<1>>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<() => 1 | Promise<1>>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<(() => 1) | (() => Promise<1>)>>().toEqualTypeOf<boolean>()
  })

  it('should be boolean for any, and false for never', () => {
    expectTypeOf<ReturnsPromise<any>>().toEqualTypeOf<boolean>()
    expectTypeOf<ReturnsPromise<never>>().toEqualTypeOf<false>()
  })

  it('should refuse what is no function', () => {
    // @ts-expect-error a promise
    expectTypeOf<ReturnsPromise<Promise<1>>>()
    // @ts-expect-error unknown
    expectTypeOf<ReturnsPromise<unknown>>()
  })
})
