import type { ParametersWithout } from '../../src/types/ParametersWithout'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('ParametersWithout', () => {
  type F = (a: string, b: number, c?: boolean) => void

  it('should be the parameters without one', () => {
    expectTypeOf<ParametersWithout<F, 0>>().toEqualTypeOf<[b: number, c?: boolean]>()
    expectTypeOf<ParametersWithout<F, 2>>().toEqualTypeOf<[a: string, b: number]>()
  })

  it('should be the parameters without several, in any order', () => {
    expectTypeOf<ParametersWithout<F, 0 | 2>>().toEqualTypeOf<[b: number]>()
    expectTypeOf<ParametersWithout<F, 2 | 1 | 0>>().toEqualTypeOf<[]>()
  })

  it('should be all of them for an index that is not there, and for none', () => {
    expectTypeOf<ParametersWithout<F, 3>>().toEqualTypeOf<Parameters<F>>()
    expectTypeOf<ParametersWithout<F, never>>().toEqualTypeOf<Parameters<F>>()
  })

  it('should keep a rest parameter, and leave out a this parameter', () => {
    expectTypeOf<ParametersWithout<(this: Date, a: 1, ...rest: 2[]) => void, 0>>().toEqualTypeOf<2[]>()
  })

  it('should be those of each member of a union', () => {
    expectTypeOf<ParametersWithout<((a: 1, b: 2) => void) | ((a: 3) => void), 0>>().toEqualTypeOf<[2] | []>()
  })

  it('should be any arguments for any, and never for never', () => {
    expectTypeOf<ParametersWithout<any, 0>>().toEqualTypeOf<unknown[]>()
    expectTypeOf<ParametersWithout<(...args: any[]) => void, 0>>().toEqualTypeOf<any[]>()
    expectTypeOf<ParametersWithout<never, 0>>().toBeNever()
  })

  it('should refuse what is no function', () => {
    // @ts-expect-error a tuple
    expectTypeOf<ParametersWithout<[1, 2], 0>>()
  })
})
