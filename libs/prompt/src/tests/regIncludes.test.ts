import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regIncludes } from '../regIncludes'

describe(regIncludes.name, () => {
  it('should match what contains the keyword', () => {
    const regex = regIncludes({ caseInsensitive: false, regexMode: false }, 'app')
    expect(regex.test('app')).toBe(true)
    expect(regex.test('pineapple')).toBe(true)
    expect(regex.test('cherry')).toBe(false)
    expect(regex.test('pineApple')).toBe(false)
  })

  it('should ignore letter casing when asked to', () => {
    expect(regIncludes({ caseInsensitive: true, regexMode: false }, 'app').test('PINEAPPLE')).toBe(true)
  })

  it('should take the keyword literally unless in regex mode', () => {
    expect(regIncludes({ caseInsensitive: false, regexMode: false }, 'a.c').test('xabcx')).toBe(false)
    expect(regIncludes({ caseInsensitive: false, regexMode: false }, 'a.c').test('xa.cx')).toBe(true)
    expect(regIncludes({ caseInsensitive: false, regexMode: true }, 'a.c').test('xabcx')).toBe(true)
  })

  it('should take a keyword that is not a valid regex literally, also in regex mode', () => {
    const regex = regIncludes({ caseInsensitive: false, regexMode: true }, 'a(')
    expect(regex.test('xa(x')).toBe(true)
    expect(regex.test('xax')).toBe(false)
  })
})
