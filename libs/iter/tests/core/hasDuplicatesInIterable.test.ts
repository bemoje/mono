import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { hasDuplicatesInIterable } from '../../src/core/hasDuplicatesInIterable'
import { it } from 'vitest'

describe(hasDuplicatesInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(hasDuplicatesInIterable('banana'), true, 'a string')
      assert.strictEqual(hasDuplicatesInIterable(new Map([['a', 1]]).values()), false, 'an iterator')
    }).not.toThrow()
  })

  it('should give false for an empty input', () => {
    expect(hasDuplicatesInIterable([])).toBe(false)
  })

  it('should read no further once a value occurs again, and close its input', () => {
    const log: unknown[] = []
    function* endless() {
      try {
        for (let index = 0; ; index++) {
          log.push(index)
          yield index % 2
        }
      } finally {
        log.push('closed')
      }
    }
    expect(hasDuplicatesInIterable(endless())).toBe(true)
    expect(log).toEqual([0, 1, 2, 'closed'])
  })

  it('should take any iterable, and no async one', () => {
    expectTypeOf(hasDuplicatesInIterable).toEqualTypeOf<(iterable: Iterable<unknown>) => boolean>()
    expectTypeOf<AsyncIterable<number>>().not.toExtend<Parameters<typeof hasDuplicatesInIterable>[0]>()
  })
})
