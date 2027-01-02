import { asDirpathGlob } from '../../src/util/asDirpathGlob'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(asDirpathGlob.name, () => {
  it.each([
    ['C:/(a|b)/c', 'C:/@(a|b)/c'],
    ['(a|(b|c))', '@(a|@(b|c))'],
    // what is no group of alternatives, or one already
    ['C:/Program Files (x86)/*', 'C:/Program Files (x86)/*'],
    ['!(a|b)/@(c|d)/?(e|f)', '!(a|b)/@(c|d)/?(e|f)'],
    ['[(]a[|]b[)]', '[(]a[|]b[)]'],
    ['(a[|]b)(c', '(a[|]b)(c'],
  ])('should write %j as %j', (glob, written) => {
    expect(asDirpathGlob(glob)).toBe(written)
  })
})
