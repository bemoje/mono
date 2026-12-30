import type { NotUndefined } from '../../src/types/NotUndefined'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('NotUndefined', () => {
  it('should take any value but undefined', () => {
    expectTypeOf<string | 0 | false | bigint | symbol>().toExtend<NotUndefined>()
    expectTypeOf<object | [] | (() => void)>().toExtend<NotUndefined>()
    expectTypeOf<null>().toExtend<NotUndefined>()
    expectTypeOf<{ a?: 1 }>().toExtend<NotUndefined>()
  })

  it('should refuse what may be undefined', () => {
    expectTypeOf<undefined>().not.toExtend<NotUndefined>()
    expectTypeOf<string | undefined>().not.toExtend<NotUndefined>()
    expectTypeOf<void>().not.toExtend<NotUndefined>()
    expectTypeOf<unknown>().not.toExtend<NotUndefined>()
  })

  it('should take any and never, which fit every type', () => {
    const isTaken = (_value: NotUndefined): boolean => {
      return true
    }
    expectTypeOf(isTaken).toBeCallableWith(1 as any)
    expectTypeOf(isTaken).toBeCallableWith(1 as never)
  })

  it('should bound a type parameter', () => {
    const wrap = <T extends NotUndefined>(value: T): [T] => {
      return [value]
    }
    expectTypeOf(wrap(null)).toEqualTypeOf<[null]>()
    // @ts-expect-error undefined
    wrap(undefined)
  })
})
