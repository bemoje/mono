import { and } from '../src/and'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatTagQuery } from '../src/formatTagQuery'
import { it } from 'vitest'
import { or } from '../src/or'

describe(formatTagQuery.name, () => {
  it('should write a query as words, and what words cannot say as or() and and()', () => {
    expect(formatTagQuery(['ts', '!test', or('source', 'config')])).toBe('ts !test source+config')
    expect(formatTagQuery([or('a'), or(and('a', 'b'), '!c'), and(or('a', 'b'))])).toBe(
      'or(a) or(and(a, b), !c) and(or(a, b))'
    )
  })
})
