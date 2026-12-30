import type { Char } from '../../src/types/Char'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('Char', () => {
  it('should be a string of one character, and never another literal', () => {
    expectTypeOf<Char<'a'>>().toEqualTypeOf<'a'>()
    expectTypeOf<Char<'ab'>>().toBeNever()
    expectTypeOf<Char<''>>().toBeNever()
  })

  it('should be the members of a union that are one character', () => {
    expectTypeOf<Char<'a' | 'bc' | ' '>>().toEqualTypeOf<'a' | ' '>()
  })

  it('should leave a string that is no literal as it is', () => {
    expectTypeOf<Char<string>>().toEqualTypeOf<string>()
    expectTypeOf<Char<Uppercase<string>>>().toEqualTypeOf<Uppercase<string>>()
  })

  it('should check the argument of a function', () => {
    const codeOf = <T extends string>(char: Char<T>): number => {
      return char.charCodeAt(0)
    }
    expect(codeOf('a')).toBe(97)
    expect(codeOf('a' as string)).toBe(97)
    // @ts-expect-error two characters
    expect(codeOf('ab')).toBe(97)
  })

  it('should be any for any, and never for never', () => {
    expectTypeOf<Char<any>>().toBeAny()
    expectTypeOf<Char<never>>().toBeNever()
  })

  it('should refuse what is no string', () => {
    // @ts-expect-error a number
    expectTypeOf<Char<1>>()
    // @ts-expect-error unknown
    expectTypeOf<Char<unknown>>()
  })
})
