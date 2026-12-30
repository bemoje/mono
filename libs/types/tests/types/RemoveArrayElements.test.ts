import type { RemoveArrayElements } from '../../src/types/RemoveArrayElements'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('RemoveArrayElements', () => {
  it('should remove the element at an index', () => {
    expectTypeOf<RemoveArrayElements<[1, 2, 3], 0>>().toEqualTypeOf<[2, 3]>()
    expectTypeOf<RemoveArrayElements<[1, 2, 3], 1>>().toEqualTypeOf<[1, 3]>()
    expectTypeOf<RemoveArrayElements<[1, 2, 3], 2>>().toEqualTypeOf<[1, 2]>()
    expectTypeOf<RemoveArrayElements<[1], 0>>().toEqualTypeOf<[]>()
  })

  it('should remove those of a union of indices, in any order', () => {
    expectTypeOf<RemoveArrayElements<[1, 2, 3, 4], 0 | 2>>().toEqualTypeOf<[2, 4]>()
    expectTypeOf<RemoveArrayElements<[1, 2, 3, 4], 2 | 0>>().toEqualTypeOf<[2, 4]>()
    expectTypeOf<RemoveArrayElements<[1, 2, 3, 4], 11 | 2 | 3>>().toEqualTypeOf<[1, 2]>()
  })

  it('should remove nothing for an index that is not there, and for none', () => {
    expectTypeOf<RemoveArrayElements<[1, 2], 5>>().toEqualTypeOf<[1, 2]>()
    expectTypeOf<RemoveArrayElements<[1, 2], -1>>().toEqualTypeOf<[1, 2]>()
    expectTypeOf<RemoveArrayElements<[1, 2], never>>().toEqualTypeOf<[1, 2]>()
    expectTypeOf<RemoveArrayElements<[], 0>>().toEqualTypeOf<[]>()
  })

  it('should keep an optional element optional', () => {
    expectTypeOf<RemoveArrayElements<[1, 2?, 3?], 0>>().toEqualTypeOf<[2?, 3?]>()
    expectTypeOf<RemoveArrayElements<[1, 2?, 3?], 1>>().toEqualTypeOf<[1, 3?]>()
    expectTypeOf<RemoveArrayElements<[1?, 2?, 3?], 1>>().toEqualTypeOf<[1?, 3?]>()
    expectTypeOf<RemoveArrayElements<[1, 2 | undefined], 0>>().toEqualTypeOf<[2 | undefined]>()
  })

  it('should keep a rest element, whatever index of it is removed', () => {
    expectTypeOf<RemoveArrayElements<[1, 2?, ...3[]], 0>>().toEqualTypeOf<[2?, ...3[]]>()
    expectTypeOf<RemoveArrayElements<[1, 2?, ...3[]], 1>>().toEqualTypeOf<[1, ...3[]]>()
    expectTypeOf<RemoveArrayElements<[1, 2?, ...3[]], 4>>().toEqualTypeOf<[1, 2?, ...3[]]>()
    expectTypeOf<RemoveArrayElements<[1, ...3[]], 4>>().toEqualTypeOf<[1, ...3[]]>()
    expectTypeOf<RemoveArrayElements<string[], 0>>().toEqualTypeOf<string[]>()
  })

  it('should keep what comes after a rest element, and give any of them for an index that falls there', () => {
    expectTypeOf<RemoveArrayElements<[0, ...1[], 2], 0>>().toEqualTypeOf<[...1[], 2]>()
    expectTypeOf<RemoveArrayElements<[0, ...1[], 2], 1>>().toEqualTypeOf<[0, ...(1 | 2)[]]>()
    expectTypeOf<RemoveArrayElements<[...1[], 2], 0>>().toEqualTypeOf<(1 | 2)[]>()
    expectTypeOf<RemoveArrayElements<readonly [...1[], 2], never>>().toEqualTypeOf<[...1[], 2]>()
  })

  it('should give any order of the elements for an index that is any number', () => {
    expectTypeOf<RemoveArrayElements<[1, 2], number>>().toEqualTypeOf<(1 | 2)[]>()
  })

  it('should take a readonly array, and give one that can be changed', () => {
    expectTypeOf<RemoveArrayElements<readonly [1, 2, 3], 1>>().toEqualTypeOf<[1, 3]>()
    expectTypeOf<RemoveArrayElements<readonly string[], 0>>().toEqualTypeOf<string[]>()
  })

  it('should remove from each member of a union', () => {
    expectTypeOf<RemoveArrayElements<[1, 2] | [3, 4, 5], 0>>().toEqualTypeOf<[2] | [4, 5]>()
  })

  it('should be any for any, and never for never', () => {
    expectTypeOf<RemoveArrayElements<any, 0>>().toBeAny()
    expectTypeOf<RemoveArrayElements<never, 0>>().toBeNever()
    expectTypeOf<RemoveArrayElements<[1, any, never, unknown], 0>>().toEqualTypeOf<[any, never, unknown]>()
  })

  it('should refuse what is no array', () => {
    // @ts-expect-error an object
    expectTypeOf<RemoveArrayElements<{ 0: 1 }, 0>>()
  })
})
