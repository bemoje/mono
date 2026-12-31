import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { colToLetter } from '../src/colToLetter'

describe(colToLetter.name, () => {
  it('should return the correct letter for column numbers', () => {
    expect(colToLetter(1)).toBe('A')
    expect(colToLetter(2)).toBe('B')
    expect(colToLetter(26)).toBe('Z')
    expect(colToLetter(27)).toBe('AA')
    expect(colToLetter(28)).toBe('AB')
    expect(colToLetter(52)).toBe('AZ')
    expect(colToLetter(53)).toBe('BA')
  })
  it('should throw an error for invalid input', () => {
    expect(() => {
      return colToLetter(-1)
    }).toThrow()
    expect(() => {
      return colToLetter(0)
    }).toThrow()
    expect(() => {
      return colToLetter(1.5)
    }).toThrow()
  })
  it('should name the given column in the error, zero-indexed or not', () => {
    expect(() => {
      return colToLetter(-1, { zeroIndexed: true })
    }).toThrow('at least 0. Got: -1')
    expect(() => {
      return colToLetter(0)
    }).toThrow('at least 1. Got: 0')
  })
  it('should return the correct letter for zero-indexed column numbers', () => {
    expect(colToLetter(0, { zeroIndexed: true })).toBe('A')
    expect(colToLetter(1, { zeroIndexed: true })).toBe('B')
    expect(colToLetter(25, { zeroIndexed: true })).toBe('Z')
    expect(colToLetter(26, { zeroIndexed: true })).toBe('AA')
    expect(colToLetter(27, { zeroIndexed: true })).toBe('AB')
  })
})
