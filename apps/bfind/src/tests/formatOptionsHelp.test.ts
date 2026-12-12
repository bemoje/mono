import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatOptionsHelp } from '../actions/search/prompt/formatOptionsHelp'
import { it } from 'vitest'
import { searchCommand } from './helpers/searchCommand'
import { searchOptions } from './helpers/searchCommand'

describe(formatOptionsHelp.name, () => {
  it('should list the arguments, then the options, each with its description in one column', () => {
    expect(formatOptionsHelp(searchCommand, searchOptions, 200).split('\n')).toEqual([
      '  [globs...]                    Globs of the path.',
      '  -p, --path [globs...]',
      '  -P, --ignore-path [globs...]  Globs of which none may match the path, plain or not.',
      '  -f, --file [regexes...]       Regexes of the content.',
      '  -s, --case-sensitive',
      '  -c, --cwd [dir]',
      '  -R, --relative',
      '  -e, --ext [exts...]',
      '  -E, --ignore-ext [exts...]',
      '  -t, --type [types...]',
      '  -T, --ignore-type [types...]',
    ])
  })

  it('should wrap a description to the width, below where it starts', () => {
    const lines = formatOptionsHelp(searchCommand, searchOptions, 76).split('\n')
    expect(lines.slice(2, 4)).toEqual([
      '  -P, --ignore-path [globs...]  Globs of which none may match the path,',
      '                                plain or not.',
    ])
    expect(
      Math.max(
        ...lines.map((line) => {
          return line.length
        })
      )
    ).toBeLessThanOrEqual(76)
  })

  it('should list only the options it is given', () => {
    const [relative] = searchOptions.filter((option) => {
      return option.name === 'relative'
    })
    expect(formatOptionsHelp(searchCommand, [relative], 200).split('\n')).toEqual([
      '  [globs...]      Globs of the path.',
      '  -R, --relative',
    ])
  })
})
