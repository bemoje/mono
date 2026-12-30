import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { keyHolding } from '../../src/internal/keyHolding'

describe(keyHolding.name, () => {
  it('should give the key of the first pair whose value is === the value', () => {
    expect(
      keyHolding(
        [
          ['a', 1],
          ['b', 2],
          ['c', 2],
        ],
        2
      )
    ).toBe('b')
    expect(
      keyHolding(
        [
          ['a', 1],
          ['b', undefined],
        ],
        undefined
      )
    ).toBe('b')
    expect(keyHolding([['a', '1']], 1 as unknown as string)).toBeUndefined()
  })
  it('should stop reading at the first pair that holds it', () => {
    const read: number[] = []
    function* pairs(): Generator<[number, string]> {
      for (let key = 0; key < 3; key++) {
        read.push(key)
        yield [key, `v${key}`]
      }
    }
    expect(keyHolding(pairs(), 'v1')).toBe(1)
    expect(read).toEqual([0, 1])
  })
  it('should give a key that is falsy', () => {
    expect(keyHolding([[0, 'a']], 'a')).toBe(0)
    expect(keyHolding([['', 'b']], 'b')).toBe('')
  })
  it('should give undefined when no value is the value', () => {
    expect(keyHolding([['a', 1]], 2)).toBeUndefined()
    expect(keyHolding([], 1)).toBeUndefined()
  })
  it('should never find NaN, and find 0 for -0', () => {
    expect(keyHolding([['a', Number.NaN]], Number.NaN)).toBeUndefined()
    expect(keyHolding([['a', 0]], -0)).toBe('a')
  })
})
