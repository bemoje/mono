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
    expect(write({ filepath: ['a', 'b c'], cwd: '.', absolute: true, text: [] })).toEqual([
      '-f',
      'a',
      'b c',
      '-c',
      '.',
      '-A',
    ])
    expect(write({ absolute: false, ext: [], action: undefined })).toEqual(['--no-absolute'])
    expect(write({})).toEqual([])
  })

  it('should write a flag by its short flag when on, and by --no- when off', () => {
    expect(write({ interactive: true, lineNumbers: true })).toEqual(['-i', '-n'])
    expect(write({ interactive: false, lineNumbers: false })).toEqual(['--no-interactive', '--no-line-numbers'])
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
      absolute: false,
      action: ['print'],
    }
    expect(parseSearchInput(searchOptions, write(values))).toEqual(values)
  })

  it('should leave out what is none of the options', () => {
    const values = { absolute: true, last: true, debug: true }
    expect(write(values)).toEqual(['-A'])
  })
})
