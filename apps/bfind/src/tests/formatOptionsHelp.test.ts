import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatOptionsHelp } from '../actions/search/prompt/formatOptionsHelp'
import { it } from 'vitest'
import { searchCommand } from './helpers/searchCommand'
import { searchOptions } from './helpers/searchCommand'

describe(formatOptionsHelp.name, () => {
  it('should list the arguments, then the options, each with its description in one column', () => {
    expect(formatOptionsHelp(searchCommand, searchOptions, 200).split('\n')).toEqual([
      '  [terms...]                 Terms of the path.',
      '  -p, --path [terms...]',
      '  -g, --glob [pattern]       A glob the path must match, at any depth unless absolute.',
      '  -f, --file [terms...]      Terms of the content.',
      '  -x, --regex [patterns...]',
      '  -c, --cwd [dir]',
      '  -R, --relative',
      '  -e, --ext [exts...]',
      '  -t, --type [types...]',
    ])
  })

  it('should wrap a description to the width, below where it starts', () => {
    const lines = formatOptionsHelp(searchCommand, searchOptions, 70).split('\n')
    expect(lines.slice(2, 4)).toEqual([
      '  -g, --glob [pattern]       A glob the path must match, at any depth',
      '                             unless absolute.',
    ])
    expect(
      Math.max(
        ...lines.map((line) => {
          return line.length
        })
      )
    ).toBeLessThanOrEqual(70)
  })

  it('should list only the options it is given', () => {
    const [relative] = searchOptions.filter((option) => {
      return option.name === 'relative'
    })
    expect(formatOptionsHelp(searchCommand, [relative], 200).split('\n')).toEqual([
      '  [terms...]      Terms of the path.',
      '  -R, --relative',
    ])
  })
})
