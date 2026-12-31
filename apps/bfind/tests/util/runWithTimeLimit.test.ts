import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runWithTimeLimit } from '../../src/util/runWithTimeLimit'

describe(runWithTimeLimit.name, () => {
  /** A regex that takes minutes to find that this text does not match. */
  const SLOW = /(a+)+$/
  const TEXT = `${'a'.repeat(40)}b`

  it('should run the function and say that it ended by itself', () => {
    const written: number[] = []
    const ended = runWithTimeLimit(() => {
      written.push(1)
    }, 1000)
    expect(ended).toBe(true)
    expect(written).toEqual([1])
  })

  it('should stop a function that takes longer, in the middle of a regex, and keep what it wrote', () => {
    const written: string[] = []
    const ended = runWithTimeLimit(() => {
      written.push('before')
      SLOW.test(TEXT)
      written.push('after')
    }, 50)
    expect(ended).toBe(false)
    // the regex takes minutes: what stands after it is written only where nothing stopped it
    expect(written).toEqual(['before'])
  })

  it('should run the next function as if nothing was stopped', () => {
    runWithTimeLimit(() => {
      SLOW.test(TEXT)
    }, 20)
    let result = false
    runWithTimeLimit(() => {
      result = /a+b$/.test(TEXT)
    }, 1000)
    expect(result).toBe(true)
  })

  it('should throw what the function throws', () => {
    expect(() => {
      return runWithTimeLimit(() => {
        throw new TypeError('no')
      }, 1000)
    }).toThrow(new TypeError('no'))
  })
})
