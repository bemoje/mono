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
    .addOption('-R, --relative')
    .addOption('-l, --last')
    .addOption('-s, --save-preset <name>', { required: false })
})
const options = getCommandOptions(root.commands.search)
const searchOptions = options.filter((option) => {
  return ['text', 'cwd', 'relative'].includes(option.name)
})

const wordsOf = (...argv: string[]) => {
  return searchWordsOf(argv, options, searchOptions)
}

describe(searchWordsOf.name, () => {
  it('should keep the words of a search as they are typed', () => {
    const words = ['-tD', '-c', 'x', '--text=-D', '-t=-s', '--no-relative', '-Rtfoo', '-', '-3', 'a', '--']
    expect(wordsOf(...words)).toEqual(words)
  })

  it('should leave out a flag that is none of a search, however it is typed', () => {
    expect(wordsOf('-D', '--debug', '--no-debug', '--debug=x', '-R')).toEqual(['-R'])
    expect(wordsOf('--no-last', '-l', '-h', '--help', '--no-help', '-R')).toEqual(['-R'])
  })

  it('should leave out an option that is none of a search with its value, however it is typed', () => {
    for (const words of [['-s', 'x'], ['-sx'], ['-s=x'], ['--save-preset', 'x'], ['--save-preset=x']]) {
      expect(wordsOf('-R', ...words, '-t', 'a'), words.join(' ')).toEqual(['-R', '-t', 'a'])
    }
    expect(wordsOf('--savePreset', 'x', '-R')).toEqual(['-R'])
  })

  it('should leave the other flags of those given together', () => {
    expect(wordsOf('-DR')).toEqual(['-R'])
    expect(wordsOf('-RD')).toEqual(['-R'])
    expect(wordsOf('-Dl')).toEqual([])
    expect(wordsOf('-Dt', 'a', 'b')).toEqual(['-t', 'a', 'b'])
    expect(wordsOf('-DcsD')).toEqual(['-csD'])
    expect(wordsOf('-DRs', 'x', '-t', 'a')).toEqual(['-R', '-t', 'a'])
    expect(wordsOf('-RsD', '-t', 'a')).toEqual(['-R', '-t', 'a'])
  })
})
