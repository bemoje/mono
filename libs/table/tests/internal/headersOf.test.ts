import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { headersOf } from '../../src/internal/headersOf'
import { it } from 'vitest'

describe(headersOf.name, () => {
  it('should give the first row as text, empty for null, undefined and a hole', () => {
    const sparse: unknown[] = ['a', 2024, null, undefined]
    sparse[5] = 'b'
    expect(headersOf([sparse, ['x']])).toStrictEqual(['a', '2024', '', '', '', 'b'])
  })

  it('should give none for a table with no rows or an empty first row', () => {
    expect(headersOf([])).toEqual([])
    expect(headersOf([[], ['x']])).toEqual([])
  })

  it('should take a readonly table of any cell', () => {
    expectTypeOf(headersOf).toEqualTypeOf<(table: readonly (readonly unknown[])[]) => string[]>()
  })
})
