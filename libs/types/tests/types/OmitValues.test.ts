import type { OmitValues } from '../../src/types/OmitValues'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

declare const symbol: unique symbol

describe('OmitValues', () => {
  it('should make a key optional whose value may be an omitted one, and keep the others', () => {
    expectTypeOf<OmitValues<{ a: string; b: number | null }, null>>().toEqualTypeOf<{
      a: string
      b?: number | null
    }>()
    expectTypeOf<OmitValues<{ a: 1; b: 2; c: 3 }, 1 | 3>>().toEqualTypeOf<{ b: 2; a?: 1; c?: 3 }>()
  })

  it('should count an overlap where neither type holds the other', () => {
    expectTypeOf<OmitValues<{ a: `a${string}` }, `${string}b`>>().toEqualTypeOf<{ a?: `a${string}` }>()
    expectTypeOf<OmitValues<{ a: { p: 1 } }, { q: 1 }>>().toEqualTypeOf<{ a?: { p: 1 } }>()
    expectTypeOf<OmitValues<{ a: `a${string}` }, 'b'>>().toEqualTypeOf<{ a: `a${string}` }>()
  })

  it('should count a wider and a narrower type', () => {
    expectTypeOf<OmitValues<{ a: number; b: 1 }, 1>>().toEqualTypeOf<{ a?: number; b?: 1 }>()
    expectTypeOf<OmitValues<{ a: 1; b: 'x' }, number>>().toEqualTypeOf<{ b: 'x'; a?: 1 }>()
  })

  it('should leave out a symbol key, and keep a number key', () => {
    expectTypeOf<OmitValues<{ [symbol]: 1; a: 1; 1: 2; 2: 3 }, 2>>().toEqualTypeOf<{ a: 1; 2: 3; 1?: 2 }>()
    expectTypeOf<OmitValues<{ [symbol]: 1; a: 1 }, 1>>().toEqualTypeOf<{ a?: 1 }>()
  })

  it('should keep an optional key optional and a readonly key readonly', () => {
    expectTypeOf<OmitValues<{ a?: 1; readonly b: 2 }, 3>>().toEqualTypeOf<{ a?: 1; readonly b: 2 }>()
    expectTypeOf<OmitValues<{ a?: 1; readonly b: 2 }, 2>>().toEqualTypeOf<{ a?: 1; readonly b?: 2 }>()
  })

  it('should be the copy of each member of a union', () => {
    expectTypeOf<OmitValues<{ a: 1 } | { b: 2 }, 1>>().toEqualTypeOf<{ a?: 1 } | { b: 2 }>()
  })

  it('should keep a record, with no undefined in its values', () => {
    expectTypeOf<OmitValues<Record<string, number>, 1>>().toEqualTypeOf<Record<string, number>>()
    expectTypeOf<OmitValues<{ [key: `x${string}`]: 1; a: 1 }, 1>>().toEqualTypeOf<{
      [key: `x${string}`]: 1
      a?: 1
    }>()
  })

  it('should make every key optional for a value of any or unknown, and none for never', () => {
    expectTypeOf<OmitValues<{ a: 1; b: 'x' }, any>>().toEqualTypeOf<{ a?: 1; b?: 'x' }>()
    expectTypeOf<OmitValues<{ a: 1; b: 'x' }, unknown>>().toEqualTypeOf<{ a?: 1; b?: 'x' }>()
    expectTypeOf<OmitValues<{ a: 1; b: 'x' }, never>>().toEqualTypeOf<{ a: 1; b: 'x' }>()
  })

  it('should make a key of any or unknown optional, and keep one of never', () => {
    expectTypeOf<OmitValues<{ a: any; b: unknown; c: never }, 1>>().toEqualTypeOf<{
      c: never
      a?: any
      b?: unknown
    }>()
  })

  it('should be a record for any, and never for never', () => {
    expectTypeOf<OmitValues<any, 1>>().toEqualTypeOf<Record<string, any>>()
    expectTypeOf<OmitValues<never, 1>>().toBeNever()
  })

  it('should be an object with the keys of a tuple, which is no plain object', () => {
    expectTypeOf<OmitValues<[1, 'a'], 1>>().toExtend<{ 0?: 1; 1: 'a' }>()
    expectTypeOf<OmitValues<[1, 'a'], 1>>().not.toExtend<readonly unknown[]>()
  })
})
