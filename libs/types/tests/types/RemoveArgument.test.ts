import type { RemoveArgument } from '../../src/types/RemoveArgument'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('RemoveArgument', () => {
  it('should be the function without the parameter', () => {
    expectTypeOf<RemoveArgument<(a: string, b: number) => boolean, 0>>().toEqualTypeOf<(b: number) => boolean>()
    expectTypeOf<RemoveArgument<(a: string) => boolean, 0>>().toEqualTypeOf<() => boolean>()
  })

  it('should be the function without several, in any order', () => {
    expectTypeOf<RemoveArgument<(a: 1, b: 2, c: 3) => 4, 2 | 0>>().toEqualTypeOf<(b: 2) => 4>()
  })

  it('should keep a this parameter', () => {
    expectTypeOf<RemoveArgument<(this: Date, a: string, b?: number) => 1, 0>>().toEqualTypeOf<
      (this: Date, b?: number) => 1
    >()
    // toEqualTypeOf does not compare a this parameter
    expectTypeOf<RemoveArgument<(this: Date, a: string) => 1, 0>>().thisParameter.toEqualTypeOf<Date>()
    expectTypeOf<RemoveArgument<(this: void, a: 1) => 1, 0>>().thisParameter.toEqualTypeOf<void>()
    expectTypeOf<RemoveArgument<(a: 1) => 1, 0>>().thisParameter.toBeUnknown()
  })

  it('should keep an optional and a rest parameter', () => {
    expectTypeOf<RemoveArgument<(a: 1, b?: 2, ...rest: 3[]) => 4, 0>>().toEqualTypeOf<(b?: 2, ...rest: 3[]) => 4>()
  })

  it('should leave the function as it is for an index that is not there, and for none', () => {
    expectTypeOf<RemoveArgument<(a: 1) => 2, 1>>().toEqualTypeOf<(a: 1) => 2>()
    expectTypeOf<RemoveArgument<(a: 1) => 2, never>>().toEqualTypeOf<(a: 1) => 2>()
  })

  it('should be each member of a union without it, with its own this', () => {
    expectTypeOf<RemoveArgument<((a: 1, b: 2) => 3) | ((this: Date, a: 4) => 5), 0>>().toEqualTypeOf<
      ((b: 2) => 3) | ((this: Date) => 5)
    >()
    type Members = RemoveArgument<((this: string, a: 1) => 3) | ((this: Date, a: 4) => 5), 0>
    expectTypeOf<Extract<Members, () => 5>>().thisParameter.toEqualTypeOf<Date>()
  })

  it('should be a function of anything for any, and never for never', () => {
    expectTypeOf<RemoveArgument<any, 0>>().toEqualTypeOf<(...args: unknown[]) => any>()
    expectTypeOf<RemoveArgument<never, 0>>().toBeNever()
  })

  it('should refuse what is no function', () => {
    // @ts-expect-error an object
    expectTypeOf<RemoveArgument<{ a: 1 }, 0>>()
  })
})
