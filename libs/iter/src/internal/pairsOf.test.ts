import { expect } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { pairsOf } from './pairsOf'

describe(pairsOf.name, () => {
  it('should give new pairs in a new array, in order', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const result = pairsOf(input)
    expect(result).toEqual(input)
    expect(result).not.toBe(input)
    expect(result[0]).not.toBe(input[0])
  })
  it('should read a Map, a generator and readonly pairs', () => {
    function* generated() {
      yield ['c', 3] as const
    }
    expect(pairsOf(new Map([['a', 1]]))).toEqual([['a', 1]])
    expect(pairsOf(generated())).toEqual([['c', 3]])
    expect(pairsOf([['b', 2]] as const)).toEqual([['b', 2]])
  })
})
