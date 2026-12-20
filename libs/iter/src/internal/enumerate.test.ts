import { describe } from 'vitest'
import { enumerate } from './enumerate'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(enumerate.name, () => {
  it('should give each value with its index', () => {
    expect([...enumerate(new Set(['a', 'b']))]).toEqual([
      [0, 'a'],
      [1, 'b'],
    ])
  })
  it('should handle an empty input', () => {
    expect([...enumerate([])]).toEqual([])
  })
  it('should read its input only as it is asked', () => {
    const read: number[] = []
    function* source() {
      for (const value of [1, 2, 3]) {
        read.push(value)
        yield value
      }
    }
    const result = enumerate(source())
    expect(read).toEqual([])
    result.next()
    expect(read).toEqual([1])
  })
  it('should close its input when the reader stops early', () => {
    let isClosed = false
    function* source() {
      try {
        yield* [1, 2]
      } finally {
        isClosed = true
      }
    }
    const [first] = enumerate(source())
    expect(first).toEqual([0, 1])
    expect(isClosed).toBe(true)
  })
})
