import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { letterToCol } from '../src/letterToCol'

describe(letterToCol.name, () => {
  it('should return the correct column number for column letters', () => {
    expect(letterToCol('A')).toBe(1)
    expect(letterToCol('B')).toBe(2)
    expect(letterToCol('Z')).toBe(26)
    expect(letterToCol('AA')).toBe(27)
    expect(letterToCol('AB')).toBe(28)
    expect(letterToCol('AZ')).toBe(52)
    expect(letterToCol('BA')).toBe(53)
  })
  it('should return the correct column number for column letters with different cases', () => {
    expect(letterToCol('a')).toBe(1)
    expect(letterToCol('b')).toBe(2)
    expect(letterToCol('z')).toBe(26)
    expect(letterToCol('aa')).toBe(27)
    expect(letterToCol('ab')).toBe(28)
    expect(letterToCol('az')).toBe(52)
    expect(letterToCol('ba')).toBe(53)
  })
  it('should throw an error for invalid input', () => {
    expect(() => {
      return letterToCol('-1')
    }).toThrow()
    expect(() => {
      return letterToCol('0')
    }).toThrow()
    expect(() => {
      return letterToCol('')
    }).toThrow()
    // upper case of it is 'SS'
    expect(() => {
      return letterToCol('\u00df')
    }).toThrow()
  })
  it('should return the correct column number for zero-indexed column letters', () => {
    expect(letterToCol('A', { zeroIndexed: true })).toBe(0)
    expect(letterToCol('B', { zeroIndexed: true })).toBe(1)
    expect(letterToCol('Z', { zeroIndexed: true })).toBe(25)
    expect(letterToCol('AA', { zeroIndexed: true })).toBe(26)
    expect(letterToCol('AB', { zeroIndexed: true })).toBe(27)
  })
})
