import { compareDigitRuns } from '../../src/internal/compareDigitRuns'
import { describe } from 'vitest'
import { digitRunsOf } from '../../src/internal/digitRunsOf'
import { expect } from 'vitest'
import { it } from 'vitest'

const compare = (a: string, b: string) => {
  return compareDigitRuns(digitRunsOf(a), digitRunsOf(b))
}

describe(compareDigitRuns.name, () => {
  it('should order a run of digits by its value', () => {
    expect(['file10', 'file2', 'file1', 'file100'].toSorted(compare)).toEqual([
      'file1',
      'file2',
      'file10',
      'file100',
    ])
  })
  it('should order each run of digits by its value, the earlier one first', () => {
    const versions = ['1.10.2', '1.2.10', '1.2.9', '10.0.0']
    expect(versions.toSorted(compare)).toEqual(['1.2.9', '1.2.10', '1.10.2', '10.0.0'])
  })
  it('should compare what is no digit by code unit', () => {
    expect(compare('B', 'a')).toBeLessThan(0)
    expect(compare('b1', 'a2')).toBeGreaterThan(0)
    expect(compare('a', 'a')).toBe(0)
  })
  it('should compare a run of digits with one that is none by code unit', () => {
    expect(compare('1a', 'a1')).toBeLessThan(0)
    expect(compare('a1', '1a')).toBeGreaterThan(0)
  })
  it('should put the string that ends first before the one that goes on', () => {
    expect(compare('file', 'file1')).toBeLessThan(0)
    expect(compare('file1a', 'file1')).toBeGreaterThan(0)
    expect(compare('', 'a')).toBeLessThan(0)
    expect(compare('', '')).toBe(0)
  })
  it('should take runs of the same value as they are written', () => {
    expect(compare('a01', 'a1')).toBeLessThan(0)
    expect(compare('a1', 'a01')).toBeGreaterThan(0)
    expect(compare('a0', 'a00')).toBeLessThan(0)
  })
  it('should compare digits of any length, beyond what a number holds', () => {
    expect(compare('9007199254740993', '9007199254740992')).toBeGreaterThan(0)
    expect(compare('100000000000000000000', '99999999999999999999')).toBeGreaterThan(0)
  })
})
