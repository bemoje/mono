import { describe } from 'vitest'
import { expect } from 'vitest'
import { includeGlobOfBefore } from '../src/includeGlobOfBefore'
import { it } from 'vitest'

describe(includeGlobOfBefore.name, () => {
  it.each([
    ['C:/a/*', 'C:/a/*'],
    ['C:/a|b', 'C:/a[|]b'],
    ['C:/(a|b)/@(c|d)', 'C:/[(]a[|]b[)]/@(c|d)'],
  ])('should write %j as %j', (before, now) => {
    expect(includeGlobOfBefore(before)).toBe(now)
  })
})
