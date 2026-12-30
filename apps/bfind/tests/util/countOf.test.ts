import { countOf } from '../../src/util/countOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(countOf.name, () => {
  it('should name one as one, and none or more as many', () => {
    expect(
      [0, 1, 2].map((count) => {
        return countOf(count, 'file')
      })
    ).toEqual(['0 files', '1 file', '2 files'])
  })

  it('should take the word for many when it is not the one with an s', () => {
    expect(
      [1, 2].map((count) => {
        return countOf(count, 'match', 'matches')
      })
    ).toEqual(['1 match', '2 matches'])
  })
})
