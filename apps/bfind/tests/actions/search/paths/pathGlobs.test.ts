import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import type { PathGlob } from '../../../../src/actions/search/paths/pathGlobs'
import { pathGlobsOf } from '../../../../src/actions/search/paths/pathGlobs'
import { wantedLiteralsOf } from '../../../../src/actions/search/paths/pathGlobs'

const patternsOf = (glob: string[]) => {
  const { wanted, ignored } = pathGlobsOf({ glob })
  const patternOf = ({ pattern }: PathGlob) => {
    return pattern
  }
  return {
    wanted: wanted.map((alternatives) => {
      return alternatives.map(patternOf)
    }),
    ignored: ignored.map(patternOf),
  }
}

describe(pathGlobsOf.name, () => {
  it('should give no globs without any', () => {
    expect(pathGlobsOf({})).toEqual({ wanted: [], ignored: [] })
    expect(pathGlobsOf({ glob: [], anywhereGlobs: ['a'] })).toEqual({ wanted: [], ignored: [] })
  })

  it('should split a glob in its alternatives, but not within parentheses, and leave out one without any', () => {
    expect(patternsOf(['.ts|*.mjs|', '|', '@(a|b).md|c', '!x|y', '!'])).toEqual({
      wanted: [
        ['.ts', '*.mjs'],
        ['@(a|b).md', 'c'],
      ],
      ignored: ['x', 'y'],
    })
  })

  it('should split beside a set of `|` or of a parenthesis, and not within it', () => {
    expect(patternsOf(['x|*a[)]*', '[(]|y[)]', 'a[|]b[)]']).wanted).toEqual([
      ['x', '*a[)]*'],
      ['[(]', 'y[)]'],
      ['a[|]b[)]'],
    ])
  })

  it('should ignore a glob that starts with an odd number of !, and want one with an even number', () => {
    expect(patternsOf(['!test', 'src', '!!docs', '!(a).ts', '!!(a).ts'])).toEqual({
      wanted: [['src'], ['docs'], ['!(a).ts']],
      ignored: ['test', '!(a).ts'],
    })
  })

  it('should read each alternative as a glob, with a backslash for a slash and in the case asked for', () => {
    const [[path, directory]] = pathGlobsOf({ glob: ['src\\index|Docs/'], caseInsensitive: true }).wanted
    expect([path.pattern, path.isOf('x/src/index'), directory.isOfDirectory]).toEqual(['src/index', true, true])
    expect(directory.isOf('a/docs')).toBe(true)
    expect(pathGlobsOf({ glob: ['Docs'] }).wanted[0][0].isOf('a/docs')).toBe(false)
  })
})

describe(wantedLiteralsOf.name, () => {
  const literalsOf = (...glob: string[]) => {
    return wantedLiteralsOf(pathGlobsOf({ glob }))
  }

  it('should give a glob without wildcards whole, each of its alternatives', () => {
    expect(literalsOf('src/index', 'a|b', 'c++ (x)')).toEqual(['src/index', 'a', 'b', 'c++ (x)'])
  })

  it('should give what is between the wildcards of a glob that has them', () => {
    expect(literalsOf('src/*.ts')).toEqual(['src/', '.ts'])
    expect(literalsOf('src/**/*.test.{ts,tsx}')).toEqual(['src', '.test.', 'ts', 'tsx'])
    expect(literalsOf('**/x', 'a/**')).toEqual(['x', 'a'])
    expect(literalsOf('app/[[]id]/page?', '@(a|b).md', 'x[0-9]y')).toEqual([
      'app/[id]/page',
      'a',
      'b',
      '.md',
      'x',
      'y',
    ])
  })

  it('should take a set of one character for that character, and no negated one', () => {
    expect(literalsOf('*[{][*]*', 'a[!]b', 'c[^]d')).toEqual(['{*', 'a', 'b', 'c', 'd'])
  })

  it('should give nothing of wildcards alone, of what is ignored, and without globs', () => {
    expect(literalsOf('*', '**', '?', '!src')).toEqual([])
    expect(literalsOf()).toEqual([])
  })
})
