import type { Pair } from '../../src/internal/Pair'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { onPair } from '../../src/internal/onPair'

const collection = { a: 1 }

function recorder() {
  const calls: unknown[][] = []
  const callback = (...args: unknown[]) => {
    calls.push(args)
    return 'given'
  }
  return { calls, callback }
}

describe(onPair.name, () => {
  it('should call the callback with (value, key, collection) and give what it gives', () => {
    const { calls, callback } = recorder()
    expect(onPair(callback, collection)(['a', 1])).toBe('given')
    expect(calls).toEqual([[1, 'a', collection]])
    expect(calls[0][2]).toBe(collection)
  })

  it('should leave out the index and the pairs that a form gives', () => {
    const { calls, callback } = recorder()
    onPair(callback, collection)(['a', 1], 0, [['a', 1]])
    expect(calls).toEqual([[1, 'a', collection]])
  })

  it('should hand on the ctx that an async form gives last', () => {
    const { calls, callback } = recorder()
    const ctx = { stop: () => {} }
    onPair(callback, collection)(['a', 1], 0, [['a', 1]], ctx)
    expect(calls).toEqual([[1, 'a', collection, ctx]])
    expect(calls[0][3]).toBe(ctx)
  })

  it('should be typed as a callback of pairs', () => {
    expectTypeOf(onPair).returns.parameters.toEqualTypeOf<[pair: Pair, ...rest: unknown[]]>()
    expectTypeOf(onPair).returns.returns.toBeAny()
  })
})
