import type { Pair } from '../../src/internal/Pair'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { onPairKey } from '../../src/internal/onPairKey'

const collection = { a: 1 }

function recorder() {
  const calls: unknown[][] = []
  const callback = (...args: unknown[]) => {
    calls.push(args)
    return 'given'
  }
  return { calls, callback }
}

describe(onPairKey.name, () => {
  it('should call the callback with (key, value, collection) and give what it gives', () => {
    const { calls, callback } = recorder()
    expect(onPairKey(callback, collection)(['a', 1])).toBe('given')
    expect(calls).toEqual([['a', 1, collection]])
    expect(calls[0][2]).toBe(collection)
  })

  it('should leave out the index and the pairs that a form gives', () => {
    const { calls, callback } = recorder()
    onPairKey(callback, collection)(['a', 1], 0, [['a', 1]])
    expect(calls).toEqual([['a', 1, collection]])
  })

  it('should hand on the ctx that an async form gives last', () => {
    const { calls, callback } = recorder()
    const ctx = { stop: () => {} }
    onPairKey(callback, collection)(['a', 1], 0, [['a', 1]], ctx)
    expect(calls).toEqual([['a', 1, collection, ctx]])
    expect(calls[0][3]).toBe(ctx)
  })

  it('should be typed as a callback of pairs', () => {
    expectTypeOf(onPairKey).returns.parameters.toEqualTypeOf<[pair: Pair, ...rest: unknown[]]>()
    expectTypeOf(onPairKey).returns.returns.toBeAny()
  })
})
