import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathAnywhereGlobsOf } from '../../../../src/actions/search/paths/pathAnywhereGlobs'

describe(pathAnywhereGlobsOf.name, () => {
  it('should give none without any', () => {
    expect(pathAnywhereGlobsOf({})).toEqual({ wanted: [], ignored: [] })
  })

  it('should ignore one that starts with !, and keep what else it is written with', () => {
    expect(pathAnywhereGlobsOf({ anywhereGlobs: ['src', '*.ts', '!a|b', '!!c', '!(d)', 'e!'] })).toEqual({
      wanted: ['src', '*.ts', 'c', '!(d)', 'e!'],
      ignored: ['a|b'],
    })
  })

  it('should take a backslash for a slash, and leave out an empty one', () => {
    expect(pathAnywhereGlobsOf({ anywhereGlobs: ['src\\a', '', '!'] })).toEqual({ wanted: ['src/a'], ignored: [] })
  })
})
