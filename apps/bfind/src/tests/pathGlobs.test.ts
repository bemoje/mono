import { basenameGlobsOf } from '../actions/search/paths/pathGlobs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathGlobsOf } from '../actions/search/paths/pathGlobs'
import { wantedLiteralsOf } from '../actions/search/paths/pathGlobs'

const plain = (pattern: string) => {
  return { pattern, isPlain: true }
}
const wildcard = (pattern: string) => {
  return { pattern, isPlain: false }
}

describe(pathGlobsOf.name, () => {
  it('should give no globs without options of the path', () => {
    expect(pathGlobsOf({})).toEqual({ wanted: [], ignored: [] })
    expect(pathGlobsOf({ filepath: [], ignoreFilepath: [], text: ['a'] })).toEqual({ wanted: [], ignored: [] })
  })

  it('should want the globs of the path and ignore those to ignore, each plain unless it has wildcards', () => {
    expect(pathGlobsOf({ filepath: ['src', '*.ts'], ignoreFilepath: ['test', 'dist/**'] })).toEqual({
      wanted: [[plain('src')], [wildcard('*.ts')]],
      ignored: [plain('test'), wildcard('dist/**')],
    })
  })

  it('should take a wildcard for one in brackets, braces and parentheses too', () => {
    const patterns = ['[id]', '{a,b}', '(group)', 'a?', '[[]id]']
    expect(pathGlobsOf({ filepath: patterns }).wanted).toEqual(
      patterns.map((pattern) => {
        return [wildcard(pattern)]
      })
    )
    expect(pathGlobsOf({ filepath: ['c++', 'a,b', 'x@y', '$x', '~tmp', 'a b.txt'] }).wanted.flat()).toEqual(
      ['c++', 'a,b', 'x@y', '$x', '~tmp', 'a b.txt'].map(plain)
    )
  })

  it('should split a glob in its alternatives, but not within parentheses, and leave out one without any', () => {
    expect(pathGlobsOf({ filepath: ['.ts|*.mjs|', '|', '@(a|b).md|c'], ignoreFilepath: ['x|y', ''] })).toEqual({
      wanted: [
        [plain('.ts'), wildcard('*.mjs')],
        [wildcard('@(a|b).md'), plain('c')],
      ],
      ignored: [plain('x'), plain('y')],
    })
  })

  it('should move a glob that starts with ! to the other side, and back for each more', () => {
    expect(pathGlobsOf({ filepath: ['!test', 'src', '!!docs', '!a|b'], ignoreFilepath: ['!*.ts', 'x'] })).toEqual({
      wanted: [[plain('src')], [plain('docs')], [wildcard('*.ts')]],
      ignored: [plain('test'), plain('a'), plain('b'), plain('x')],
    })
  })

  it('should leave a ! alone that is of the glob itself, and one that nothing follows out', () => {
    expect(pathGlobsOf({ filepath: ['!(a).ts', '!!(a).ts', '!', 'a!b'] })).toEqual({
      wanted: [[wildcard('!(a).ts')], [plain('a!b')]],
      ignored: [wildcard('!(a).ts')],
    })
  })

  it('should take a backslash for a slash', () => {
    expect(pathGlobsOf({ filepath: ['src\\index', 'src\\*.ts'] }).wanted).toEqual([
      [plain('src/index')],
      [wildcard('src/*.ts')],
    ])
  })
})

describe(basenameGlobsOf.name, () => {
  it('should read the globs of the name as those of the path, and give no globs of the path', () => {
    const options = { basename: ['test', '!*.md'], ignoreBasename: ['x|y'], filepath: ['src'] }
    expect(basenameGlobsOf(options)).toEqual({
      wanted: [[plain('test')]],
      ignored: [wildcard('*.md'), plain('x'), plain('y')],
    })
    expect(basenameGlobsOf({ filepath: ['src'] })).toEqual({ wanted: [], ignored: [] })
  })
})

describe(wantedLiteralsOf.name, () => {
  const literalsOf = (...filepath: string[]) => {
    return wantedLiteralsOf(pathGlobsOf({ filepath }))
  }

  it('should give a plain glob whole, each of its alternatives', () => {
    expect(literalsOf('src/index', 'a|b')).toEqual(['src/index', 'a', 'b'])
  })

  it('should give what is between the wildcards of a glob that has them', () => {
    expect(literalsOf('src/*.ts')).toEqual(['src/', '.ts'])
    expect(literalsOf('src/**/*.test.{ts,tsx}')).toEqual(['src', '.test.', 'ts', 'tsx'])
    expect(literalsOf('**/x', 'a/**')).toEqual(['x', 'a'])
    expect(literalsOf('app/[[]id]/page?', '@(a|b).md', 'x[0-9]y')).toEqual([
      'app/',
      'id]/page',
      'a',
      'b',
      '.md',
      'x',
      'y',
    ])
  })

  it('should give nothing of wildcards alone, of what is ignored, and without globs', () => {
    expect(literalsOf('*', '**', '?', '!src')).toEqual([])
    expect(wantedLiteralsOf(pathGlobsOf({ ignoreFilepath: ['src'] }))).toEqual([])
    expect(literalsOf()).toEqual([])
  })
})
