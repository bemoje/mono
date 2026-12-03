import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regExact } from '../regExact'

describe(regExact.name, () => {
  it('should match the keyword and nothing but it', () => {
    const regex = regExact({ caseInsensitive: false, regexMode: false }, 'app')
    expect(regex.test('app')).toBe(true)
    expect(regex.test('apple')).toBe(false)
    expect(regex.test('snapp')).toBe(false)
    expect(regex.test('App')).toBe(false)
  })

  it('should ignore letter casing when asked to', () => {
    expect(regExact({ caseInsensitive: true, regexMode: false }, 'app').test('APP')).toBe(true)
  })

  it('should take the keyword literally unless in regex mode', () => {
    expect(regExact({ caseInsensitive: false, regexMode: false }, 'a.c').test('abc')).toBe(false)
    expect(regExact({ caseInsensitive: false, regexMode: false }, 'a.c').test('a.c')).toBe(true)
    expect(regExact({ caseInsensitive: false, regexMode: true }, 'a.c').test('abc')).toBe(true)
  })

  it('should take a keyword that is not a valid regex literally, also in regex mode', () => {
    const regex = regExact({ caseInsensitive: false, regexMode: true }, 'a(')
    expect(regex.test('a(')).toBe(true)
    expect(regex.test('a')).toBe(false)
  })
})
