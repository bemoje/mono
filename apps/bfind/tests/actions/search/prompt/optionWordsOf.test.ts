import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionWordsOf } from '../../../../src/actions/search/prompt/optionWordsOf'
import { parseSearchInput } from '../../../../src/actions/search/prompt/parseSearchInput'
import { searchOptions } from '../../../helpers/searchCommand'

const write = (values: Parameters<typeof optionWordsOf>[1]) => {
  return optionWordsOf(searchOptions, values)
}

describe(optionWordsOf.name, () => {
  it('should write each option with its values, a flag that is off by its negation, and none for an option without values', () => {
    expect(write({ filepath: ['a', 'b c'], cwd: '.', relative: true, text: [] })).toEqual([
      '-f',
      'a',
      'b c',
      '-c',
      '.',
      '-R',
    ])
    expect(write({ relative: false, ext: [], action: undefined })).toEqual(['--no-relative'])
    expect(write({})).toEqual([])
  })

  it('should write a value that starts with a dash in the word of its option', () => {
    expect(write({ text: ['-x', 'a', '--y'], cwd: '-dir' })).toEqual([
      '--text=-x',
      'a',
      '--text=--y',
      '--cwd=-dir',
    ])
  })

  it('should give words that are read as the same options', () => {
    const values = {
      filepath: ['a b', '-x'],
      basename: ['!*.md'],
      text: ['--foo', `it's`, '-t'],
      ext: ['ts'],
      cwd: '--dir',
      relative: false,
      action: ['print'],
    }
    expect(parseSearchInput(searchOptions, write(values))).toEqual(values)
  })

  it('should leave out what is none of the options', () => {
    const values = { relative: true, noInteractive: true, debug: true }
    expect(write(values)).toEqual(['-R'])
  })
})
