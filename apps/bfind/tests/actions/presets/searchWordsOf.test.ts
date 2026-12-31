import { Command } from '@bemoje/cli/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { it } from 'vitest'
import { searchWordsOf } from '../../../src/actions/presets/searchWordsOf'

const root = new Command('bfind').addOption('-D, --debug').addCommand('search', (cmd) => {
  return cmd
    .addOption('-t, --text [regexes...]')
    .addOption('-c, --cwd [dir]', { implicitValue: '.' })
    .addOption('-A, --absolute')
    .addOption('-l, --last')
    .addOption('-s, --save-preset <name>', { required: false })
})
const options = getCommandOptions(root.commands.search)
const searchOptions = options.filter((option) => {
  return ['text', 'cwd', 'absolute'].includes(option.name)
})

const wordsOf = (...argv: string[]) => {
  return searchWordsOf(argv, options, searchOptions)
}

describe(searchWordsOf.name, () => {
  it('should keep the words of a search as they are typed', () => {
    const words = ['-tD', '-c', 'x', '--text=-D', '-t=-s', '--no-absolute', '-Atfoo', '-', '-3', 'a', '--']
    expect(wordsOf(...words)).toEqual(words)
  })

  it('should leave out a flag that is none of a search, however it is typed', () => {
    expect(wordsOf('-D', '--debug', '--no-debug', '--debug=x', '-A')).toEqual(['-A'])
    expect(wordsOf('--no-last', '-l', '-h', '--help', '--no-help', '-A')).toEqual(['-A'])
  })

  it('should leave out an option that is none of a search with its value, however it is typed', () => {
    for (const words of [['-s', 'x'], ['-sx'], ['-s=x'], ['--save-preset', 'x'], ['--save-preset=x']]) {
      expect(wordsOf('-A', ...words, '-t', 'a'), words.join(' ')).toEqual(['-A', '-t', 'a'])
    }
    expect(wordsOf('--savePreset', 'x', '-A')).toEqual(['-A'])
  })

  it('should leave the other flags of those given together', () => {
    expect(wordsOf('-DA')).toEqual(['-A'])
    expect(wordsOf('-AD')).toEqual(['-A'])
    expect(wordsOf('-Dl')).toEqual([])
    expect(wordsOf('-Dt', 'a', 'b')).toEqual(['-t', 'a', 'b'])
    expect(wordsOf('-DcsD')).toEqual(['-csD'])
    expect(wordsOf('-DAs', 'x', '-t', 'a')).toEqual(['-A', '-t', 'a'])
    expect(wordsOf('-AsD', '-t', 'a')).toEqual(['-A', '-t', 'a'])
  })
})
