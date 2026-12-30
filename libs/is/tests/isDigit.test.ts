import type { DigitCharacter } from 'type-fest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isDigit } from '../src/isDigit'
import { it } from 'vitest'

describe(isDigit.name, () => {
  it('should return true for digit characters', () => {
    expect(isDigit('0')).toBe(true)
    expect(isDigit('1')).toBe(true)
    expect(isDigit('5')).toBe(true)
    expect(isDigit('9')).toBe(true)
  })

  it('should return false for non-digit characters', () => {
    expect(isDigit('a')).toBe(false)
    expect(isDigit('A')).toBe(false)
    expect(isDigit(' ')).toBe(false)
    expect(isDigit('!')).toBe(false)
    expect(isDigit('€')).toBe(false)
  })

  it('should return false for no character and for several', () => {
    expect(isDigit('')).toBe(false)
    expect(isDigit('12')).toBe(false)
    expect(isDigit('1\n')).toBe(false)
  })

  it('should narrow a string to a digit, and leave it a string where it is none', () => {
    const text = '5' as string
    if (isDigit(text)) {
      expectTypeOf(text).toEqualTypeOf<DigitCharacter>()
    } else {
      expectTypeOf(text).toEqualTypeOf<string>()
    }
  })

  it('should split a union', () => {
    const text = '5' as '5' | 'a'
    if (isDigit(text)) {
      expectTypeOf(text).toEqualTypeOf<'5'>()
    } else {
      expectTypeOf(text).toEqualTypeOf<'a'>()
    }
  })
})
