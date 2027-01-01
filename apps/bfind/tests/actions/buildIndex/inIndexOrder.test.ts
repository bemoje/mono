import { describe } from 'vitest'
import { expect } from 'vitest'
import { inIndexOrder } from '../../../src/actions/buildIndex/inIndexOrder'
import { it } from 'vitest'

describe(inIndexOrder.name, () => {
  const ORDERED = [
    '/r/a.ts',
    '/r/B.ts',
    '/r/c.ts',
    '/r/_d.ts',
    '/r/a/y.ts',
    '/r/a/z.ts',
    '/r/A-b/x.ts',
    '/r/b/x.ts',
    '/r/a/deep/x.ts',
  ]

  it('should put those higher up first, directories and names in any case, however they come', () => {
    expect(inIndexOrder([...ORDERED].reverse())).toEqual(ORDERED)
    expect(inIndexOrder([...ORDERED].sort())).toEqual(ORDERED)
  })

  it('should give one order to names that differ in case alone', () => {
    const paths = ['/r/a/x', '/r/A/x', '/r/a/X']
    expect(inIndexOrder([...paths].reverse())).toEqual(inIndexOrder(paths))
    expect(inIndexOrder(paths)).toEqual(['/r/A/x', '/r/a/X', '/r/a/x'])
  })
})
