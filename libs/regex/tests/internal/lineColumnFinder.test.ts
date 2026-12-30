import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { lineColumnFinder } from '../../src/internal/lineColumnFinder'
import { vi } from 'vitest'

// The plain way to find them, which reads the whole content for every index: what the finder has to agree with
function expected(content: string, index: number) {
  const before = content.slice(0, Math.max(0, index)).split('\n')
  return { line: before.length, column: index - (before.join('\n').length - before.at(-1)!.length) }
}

describe(lineColumnFinder.name, () => {
  it('should count lines from 1 and columns from 0', () => {
    const find = lineColumnFinder(() => {
      return 'ab\ncd'
    })
    expect(find(0)).toEqual({ line: 1, column: 0 })
    expect(find(1)).toEqual({ line: 1, column: 1 })
    expect(find(3)).toEqual({ line: 2, column: 0 })
    expect(find(4)).toEqual({ line: 2, column: 1 })
  })

  it('should count a line break as the last column of the line it ends', () => {
    const find = lineColumnFinder(() => {
      return 'ab\n\ncd'
    })
    expect(find(2)).toEqual({ line: 1, column: 2 })
    expect(find(3)).toEqual({ line: 2, column: 0 })
    expect(find(4)).toEqual({ line: 3, column: 0 })
  })

  it('should give the end of the content, and what is past it, as columns of the last line', () => {
    const find = lineColumnFinder(() => {
      return 'ab\ncd'
    })
    expect(find(5)).toEqual({ line: 2, column: 2 })
    expect(find(9)).toEqual({ line: 2, column: 6 })
    expect(
      lineColumnFinder(() => {
        return 'ab\n'
      })(3)
    ).toEqual({ line: 2, column: 0 })
  })

  it('should give line 1 for content without a line break, and for empty content', () => {
    expect(
      lineColumnFinder(() => {
        return 'abc'
      })(2)
    ).toEqual({ line: 1, column: 2 })
    expect(
      lineColumnFinder(() => {
        return ''
      })(0)
    ).toEqual({ line: 1, column: 0 })
  })

  it('should answer in any order of indices', () => {
    const find = lineColumnFinder(() => {
      return 'a\nb\nc\nd'
    })
    expect(
      [6, 0, 4, 2, 4].map((index) => {
        return find(index).line
      })
    ).toEqual([4, 1, 3, 2, 3])
  })

  it('should give the same answer for an index whatever was asked before it', () => {
    const content = 'one\ntwo\n\nfour\nfive and six\n\n\nlast'
    for (let first = 0; first <= content.length; first++) {
      for (let second = 0; second <= content.length; second++) {
        const find = lineColumnFinder(() => {
          return content
        })
        find(first)
        expect(find(second), `${second} after ${first}`).toEqual(expected(content, second))
        expect(find(first), `${first} after ${second}`).toEqual(expected(content, first))
      }
    }
  })

  it('should count an index before the content as columns before the first line', () => {
    const find = lineColumnFinder(() => {
      return 'ab\ncd'
    })
    expect(find(4)).toEqual({ line: 2, column: 1 })
    expect(find(-1)).toEqual({ line: 1, column: -1 })
  })

  it('should read the content only as far as the highest index asked for, and only once', () => {
    const content = 'ab\n'.repeat(1000)
    const indexOf = vi.spyOn(String.prototype, 'indexOf')
    try {
      const find = lineColumnFinder(() => {
        return content
      })
      expect(indexOf).not.toHaveBeenCalled()

      // Index 4 is in the second line: its end is looked for, and nothing after it
      find(4)
      expect(indexOf.mock.calls).toEqual([
        ['\n', 0],
        ['\n', 3],
      ])

      // Nothing is read again for what is already known
      find(0)
      find(5)
      expect(indexOf).toHaveBeenCalledTimes(2)

      // To the end, and then no further
      find(content.length)
      const callsToTheEnd = indexOf.mock.calls.length
      expect(callsToTheEnd).toBe(1001)
      find(content.length + 5)
      find(7)
      expect(indexOf).toHaveBeenCalledTimes(callsToTheEnd)
    } finally {
      indexOf.mockRestore()
    }
  })

  it('should agree with reading the whole content, for every index of contents of many shapes', () => {
    const contents = [
      '',
      '\n',
      '\n\n\n',
      'a',
      'a\n',
      '\na',
      'ab\r\ncd\r\n',
      'one\ntwo\n\nfour\n',
      'x\n'.repeat(33),
    ]
    for (const content of contents) {
      const find = lineColumnFinder(() => {
        return content
      })
      for (let index = 0; index <= content.length + 1; index++) {
        expect(find(index), `${JSON.stringify(content)} at ${index}`).toEqual(expected(content, index))
      }
    }
  })
})
