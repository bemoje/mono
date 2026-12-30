import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { parseFirstSeenTimes } from '../../../src/lib/report/parseFirstSeenTimes'

describe(parseFirstSeenTimes.name, () => {
  it('should give times in ms by path', () => {
    expectTypeOf(parseFirstSeenTimes).returns.toEqualTypeOf<Map<string, number>>()
  })

  it('should give each added file the time of its commit', () => {
    const times = parseFirstSeenTimes(['commit\t100', 'A\ta.ts', 'A\tdir/b c.ts', '', 'commit\t200', 'A\td.ts'])
    expect(Object.fromEntries(times)).toEqual({ 'a.ts': 100_000, 'dir/b c.ts': 100_000, 'd.ts': 200_000 })
  })

  it('should give a renamed file the time of what it was renamed from, through every rename', () => {
    const times = parseFirstSeenTimes([
      'commit\t100',
      'A\ta.ts',
      'commit\t200',
      'R100\ta.ts\tb.ts',
      'commit\t300',
      'R087\tb.ts\tc.ts',
    ])
    expect(times.get('c.ts')).toBe(100_000)
  })

  it('should keep the earliest time of a path that is added again, or that a younger file is renamed to', () => {
    const times = parseFirstSeenTimes([
      'commit\t100',
      'A\ta.ts',
      'commit\t200',
      'A\ta.ts',
      'A\tb.ts',
      'commit\t300',
      'R100\tb.ts\ta.ts',
    ])
    expect(times.get('a.ts')).toBe(100_000)
  })

  it('should give a rename from a path it did not see the time of the rename', () => {
    expect(parseFirstSeenTimes(['commit\t100', 'R100\ta.ts\tb.ts']).get('b.ts')).toBe(100_000)
  })

  it('should give nothing for an empty log', () => {
    expect(parseFirstSeenTimes([]).size).toBe(0)
  })
})
