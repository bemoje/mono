import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regStartsWith } from '../regStartsWith'

describe(regStartsWith.name, () => {
  it('should match what starts with the keyword', () => {
    const regex = regStartsWith({ caseInsensitive: false, regexMode: false }, 'app')
    expect(regex.test('app')).toBe(true)
    expect(regex.test('apple')).toBe(true)
    expect(regex.test('snapp')).toBe(false)
    expect(regex.test('Apple')).toBe(false)
  })

  it('should ignore letter casing when asked to', () => {
    expect(regStartsWith({ caseInsensitive: true, regexMode: false }, 'app').test('APPLE')).toBe(true)
  })

  it('should take the keyword literally unless in regex mode', () => {
    expect(regStartsWith({ caseInsensitive: false, regexMode: false }, 'a.c').test('abcd')).toBe(false)
    expect(regStartsWith({ caseInsensitive: false, regexMode: false }, 'a.c').test('a.cd')).toBe(true)
    expect(regStartsWith({ caseInsensitive: false, regexMode: true }, 'a.c').test('abcd')).toBe(true)
  })

  it('should take a keyword that is not a valid regex literally, also in regex mode', () => {
    const regex = regStartsWith({ caseInsensitive: false, regexMode: true }, 'a(')
    expect(regex.test('a(b')).toBe(true)
    expect(regex.test('ab')).toBe(false)
  })
})
