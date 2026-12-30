import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { rexec } from '../src/rexec'

describe(rexec.name, () => {
  it('example', () => {
    const re = /(?<g1>a)/g
    const str = 'Anthony wants a girlfriend.'
    const result = [...rexec(re, str)]
    expect(result).toStrictEqual([
      { index: 9, match: 'a', groups: { g1: 'a' }, lastIndex: 10, location: [1, 9] },
      { index: 14, match: 'a', groups: { g1: 'a' }, lastIndex: 15, location: [1, 14] },
    ])
  })

  it('should return an array that has the correct match details', () => {
    const res = rexec(/a(b)c/g, 'abc')
    expect(res[0]).toEqual({ index: 0, lastIndex: 3, location: [1, 0], groups: {}, match: 'abc' })
    expect(res).toHaveLength(1)
  })

  it('should return an array that has the correct match details for multiple matches', () => {
    const res = rexec(/a(b)c/g, 'abc abc')
    expect(res[0]).toEqual({ index: 0, lastIndex: 3, location: [1, 0], groups: {}, match: 'abc' })
    expect(res[1]).toEqual({ index: 4, lastIndex: 7, location: [1, 4], groups: {}, match: 'abc' })
    expect(res).toHaveLength(2)
  })

  it('should give the line and the column within that line for a match after the first line', () => {
    const res = rexec(/b/g, 'a\nxb\n\nb')
    expect(
      res.map((r) => {
        return r.location
      })
    ).toEqual([
      [2, 1],
      [4, 0],
    ])
  })

  it('should find every match of a regex that has no g flag', () => {
    expect(
      rexec(/a/, 'aba').map((r) => {
        return r.index
      })
    ).toEqual([0, 2])
  })

  it('should step past a match that is empty', () => {
    expect(
      rexec(/x*/g, 'ab').map((r) => {
        return [r.index, r.lastIndex, r.match]
      })
    ).toEqual([
      [0, 0, ''],
      [1, 1, ''],
      [2, 2, ''],
    ])
  })

  it('should start at the beginning whatever the lastIndex of the regex, and leave the regex as it is', () => {
    const re = /a/g
    re.lastIndex = 2
    expect(rexec(re, 'aaa')).toHaveLength(3)
    expect(re.lastIndex).toBe(2)
  })

  it('should correctly handle regex with groups', () => {
    const res = rexec(/a(b)c/g, 'abc')
    expect(res[0]).toEqual({ index: 0, lastIndex: 3, location: [1, 0], groups: {}, match: 'abc' })
  })
})
