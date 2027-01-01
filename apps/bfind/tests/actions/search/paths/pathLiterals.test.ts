import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathLiteralsOf } from '../../../../src/actions/search/paths/pathLiterals'

describe(pathLiteralsOf.name, () => {
  it('should give none without any', () => {
    expect(pathLiteralsOf({})).toEqual({ wanted: [], ignored: [] })
  })

  it('should ignore one that starts with !, and keep what else it is written with', () => {
    expect(pathLiteralsOf({ literal: ['src', '*.ts', '!a|b', '!!c', '!(d)', 'e!'] })).toEqual({
      wanted: ['src', '*.ts', 'c', '!(d)', 'e!'],
      ignored: ['a|b'],
    })
  })

  it('should take a backslash for a slash, and leave out an empty one', () => {
    expect(pathLiteralsOf({ literal: ['src\\a', '', '!'] })).toEqual({ wanted: ['src/a'], ignored: [] })
  })
})
