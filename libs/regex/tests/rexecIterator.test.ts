import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'node:util'
import { it } from 'vitest'
import { rexecIterator } from '../src/rexecIterator'
import { vi } from 'vitest'

// A match or a group as the plain data it gives for JSON. A group that took no part in the match is left out of it.
const plain = (value: unknown) => {
  return JSON.parse(JSON.stringify(value))
}

describe(rexecIterator.name, () => {
  it('should give where each match starts and ends, as index and as line and column, and its text', () => {
    const results = [...rexecIterator(/b+/, 'a\nxbb\n\nb')]
    expect(
      results.map(({ index, lastIndex, location, lastLocation, match }) => {
        return {
          index,
          lastIndex,
          location,
          lastLocation,
          match,
        }
      })
    ).toEqual([
      {
        index: 3,
        lastIndex: 5,
        location: { line: 2, column: 1 },
        lastLocation: { line: 2, column: 3 },
        match: 'bb',
      },
      {
        index: 7,
        lastIndex: 8,
        location: { line: 4, column: 0 },
        lastLocation: { line: 4, column: 1 },
        match: 'b',
      },
    ])
  })

  it('should give every match whatever flags the regex has, also g and d', () => {
    for (const regex of [/a/, /a/g, /a/d, /a/dg, /A/i, /a/gimsu]) {
      expect(
        [...rexecIterator(regex, 'a\na')].map((result) => {
          return result.index
        }),
        String(regex)
      ).toEqual([0, 2])
    }
  })

  it('should give each named group its own range, location and text', () => {
    const [result] = [...rexecIterator<'word' | 'digits'>(/x(?<word>bc) (?<digits>\d+)/, 'a\nxbc 42')]
    expect(plain(result.groups)).toEqual({
      word: {
        index: 3,
        lastIndex: 5,
        location: { line: 2, column: 1 },
        lastLocation: { line: 2, column: 3 },
        match: 'bc',
      },
      digits: {
        index: 6,
        lastIndex: 8,
        location: { line: 2, column: 4 },
        lastLocation: { line: 2, column: 6 },
        match: '42',
      },
    })
  })

  it('should give undefined for a named group that took no part in the match, and keep one that matched nothing', () => {
    const [result] = [...rexecIterator<'maybe' | 'empty'>(/a(?<maybe>b)?(?<empty>x*)/, 'ac')]
    expect(Object.keys(result.groups)).toEqual(['maybe', 'empty'])
    expect(result.groups.maybe).toBeUndefined()
    expect(plain(result.groups.empty)).toEqual({
      index: 1,
      lastIndex: 1,
      location: { line: 1, column: 1 },
      lastLocation: { line: 1, column: 1 },
      match: '',
    })
  })

  it('should give no groups for a regex without named groups', () => {
    expect([...rexecIterator(/a(b)/, 'ab')][0].groups).toEqual({})
  })

  it('should step past a match that is empty, and end', () => {
    expect(
      [...rexecIterator(/x*/, 'ab')].map((result) => {
        return [result.index, result.lastIndex]
      })
    ).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ])
  })

  it('should step past an empty match by a whole character with the u or v flag, by half of one without', () => {
    // An emoji is two code units
    const indices = (regex: RegExp) => {
      return [...rexecIterator(regex, '😀')].map((result) => {
        return result.index
      })
    }
    expect(indices(/(?:)/u)).toEqual([0, 2])
    expect(indices(/(?:)/v)).toEqual([0, 2])
    expect(indices(/(?:)/)).toEqual([0, 1, 2])
  })

  it('should start at the beginning whatever the lastIndex of the regex, and leave the regex as it is', () => {
    const regex = /a/g
    regex.lastIndex = 2
    expect([...rexecIterator(regex, 'aaa')]).toHaveLength(3)
    expect(regex.lastIndex).toBe(2)
  })

  it('should search only as far as the caller reads', () => {
    const exec = vi.spyOn(RegExp.prototype, 'exec')
    try {
      // Other code searches with a regex too, so only the searches for this one are counted
      const searches = () => {
        return exec.mock.contexts.filter((regex) => {
          return (regex as RegExp).source === 'needle'
        }).length
      }
      const iterator = rexecIterator(/needle/, 'needle needle needle')
      expect(searches()).toBe(0)
      expect(iterator.next().value.index).toBe(0)
      expect(searches()).toBe(1)
      expect(iterator.next().value.index).toBe(7)
      expect(searches()).toBe(2)
    } finally {
      exec.mockRestore()
    }
  })

  it('should not look for a line or a column before a location is read', () => {
    // The lines are found by looking for line breaks in the string
    const indexOf = vi.spyOn(String.prototype, 'indexOf')
    try {
      const results = [...rexecIterator(/(?<letter>b)/, 'a\nb\nb')]
      expect(
        results.map((result) => {
          return [result.index, result.lastIndex, result.match]
        })
      ).toEqual([
        [2, 3, 'b'],
        [4, 5, 'b'],
      ])
      expect(indexOf).not.toHaveBeenCalled()

      expect(results[0].location).toEqual({ line: 2, column: 0 })
      expect(indexOf).toHaveBeenCalled()
    } finally {
      indexOf.mockRestore()
    }
  })

  it('should give the right location whenever it is read, in any order, also after the search has ended', () => {
    const results = [...rexecIterator(/(?<letter>b)/, 'b\n\nab\n b')]
    expect(results[2].groups.letter!.lastLocation).toEqual({ line: 4, column: 2 })
    expect(results[0].location).toEqual({ line: 1, column: 0 })
    expect(results[1].lastLocation).toEqual({ line: 3, column: 2 })
    expect(results[2].location).toEqual({ line: 4, column: 1 })
    expect(results[1].groups.letter!.location).toEqual({ line: 3, column: 1 })
  })

  it('should give a match with its groups as plain data for JSON', () => {
    const [result] = [...rexecIterator(/a(?<letter>b)(?<maybe>c)?/, '\nab')]
    expect(plain(result)).toEqual({
      index: 1,
      lastIndex: 3,
      location: { line: 2, column: 0 },
      lastLocation: { line: 2, column: 2 },
      match: 'ab',
      groups: {
        letter: {
          index: 2,
          lastIndex: 3,
          location: { line: 2, column: 1 },
          lastLocation: { line: 2, column: 2 },
          match: 'b',
        },
      },
    })
  })

  it('should print a match and a group as their data, with every group by name', () => {
    const [result] = [...rexecIterator(/a(?<letter>b)(?<maybe>c)?/, '\nab')]
    const letter = {
      index: 2,
      lastIndex: 3,
      location: { line: 2, column: 1 },
      lastLocation: { line: 2, column: 2 },
      match: 'b',
    }
    expect(inspect(result.groups.letter)).toBe(inspect(letter))
    expect(inspect(result, { depth: null })).toBe(
      inspect(
        {
          index: 1,
          lastIndex: 3,
          location: { line: 2, column: 0 },
          lastLocation: { line: 2, column: 2 },
          match: 'ab',
          groups: { letter, maybe: undefined },
        },
        { depth: null }
      )
    )
  })
})
