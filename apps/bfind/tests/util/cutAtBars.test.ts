import { cutAtBars } from '../../src/util/cutAtBars'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(cutAtBars.name, () => {
  it.each([
    ['a', ['a']],
    ['', ['']],
    ['a||b|', ['a', '', 'b', '']],
    ['@(a|b)|c', ['@(a|b)', 'c']],
    // in parentheses at any depth
    ['@(a|@(b|c)|d)|e', ['@(a|@(b|c)|d)', 'e']],
    // a parenthesis without another is a character
    ['a(b|c', ['a(b', 'c']],
    ['a|b)', ['a', 'b)']],
    ['a[|]b|[(]c|d)', ['a[|]b', '[(]c', 'd)']],
  ])('should cut %j into %j', (glob, pieces) => {
    expect(cutAtBars(glob)).toEqual(pieces)
  })
})
