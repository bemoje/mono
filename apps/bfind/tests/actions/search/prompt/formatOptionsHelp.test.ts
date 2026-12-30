import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatOptionsHelp } from '../../../../src/actions/search/prompt/formatOptionsHelp'
import { it } from 'vitest'
import { searchCommand } from '../../../helpers/searchCommand'
import { searchOptions } from '../../../helpers/searchCommand'

describe(formatOptionsHelp.name, () => {
  it('should list the arguments, then the options, each with its description in one column', () => {
    expect(formatOptionsHelp(searchCommand, searchOptions, 200).split('\n')).toEqual([
      '  [globs...]                 Globs of the path.',
      '  -f, --filepath [globs...]  Globs that each must match the path, and none with !.',
      '  -b, --basename [globs...]',
      '  -t, --text [regexes...]    Regexes of the content.',
      '  -c, --cwd [dir]',
      '  -R, --relative',
      '  -e, --ext [kinds...]',
      '  -a, --action [actions...]  (choices: print, copyPaths)',
    ])
  })

  it('should wrap a description to the width, below where it starts', () => {
    const lines = formatOptionsHelp(searchCommand, searchOptions, 72).split('\n')
    expect(lines.slice(1, 3)).toEqual([
      '  -f, --filepath [globs...]  Globs that each must match the path, and',
      '                             none with !.',
    ])
    expect(
      Math.max(
        ...lines.map((line) => {
          return line.length
        })
      )
    ).toBeLessThanOrEqual(72)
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
