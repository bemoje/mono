import type { AnywhereAlternative } from '../../../../src/actions/search/paths/pathAnywhereGlobs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathAnywhereGlobsOf } from '../../../../src/actions/search/paths/pathAnywhereGlobs'

describe(pathAnywhereGlobsOf.name, () => {
  it('should give none without any', () => {
    expect(pathAnywhereGlobsOf({})).toEqual({ wanted: [], ignored: [] })
  })

  /** What is wanted and ignored, a glob with a wildcard as its pattern. */
  const readOf = (...anywhereGlobs: string[]) => {
    const { wanted, ignored } = pathAnywhereGlobsOf({ anywhereGlobs })
    const textOf = (alternative: AnywhereAlternative) => {
      return typeof alternative === 'string' ? alternative : { glob: alternative.pattern }
    }
    return {
      wanted: wanted.map((alternatives) => {
        return alternatives.map(textOf)
      }),
      ignored: ignored.map(textOf),
    }
  }

  it('should ignore one that starts with !, and keep what else it is written with', () => {
    expect(readOf('src', '!!c', '!(d)', 'e!')).toEqual({
      wanted: [['src'], ['c'], ['!(d)'], ['e!']],
      ignored: [],
    })
  })

  it('should read each alternative by itself, one with a wildcard as a glob', () => {
    expect(readOf('*.ts|readme', 'a[|]b|(c|d)', '!e|f?')).toEqual({
      wanted: [
        [{ glob: '*.ts' }, 'readme'],
        ['a|b', '(c|d)'],
      ],
      ignored: ['e', { glob: 'f?' }],
    })
  })

  it('should take a backslash for a slash, and leave out an empty one', () => {
    expect(readOf('src\\a', '', '!', '|')).toEqual({ wanted: [['src/a']], ignored: [] })
    // a share keeps both of its slashes, wherever it is
    expect(readOf('a|\\\\srv\\x')).toEqual({ wanted: [['a', '//srv/x']], ignored: [] })
  })
})
