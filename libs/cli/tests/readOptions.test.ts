import type { Option } from '../src/types/Option'
import type { GivenOption } from '../src/types/GivenOption'
import assert from 'node:assert'
import { createOption } from '../src/lib/internal/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readOptions } from '../src/readOptions'

const OPTIONS: readonly Option[] = [
  createOption('-f, --filepath [globs...]', { takesBareWords: true, negate: true }),
  createOption('-t, --text [regexes...]', { negate: true }),
  createOption('-i, --include <globs...>', { negate: true }),
  createOption('-c, --cwd [dir]', { implicitValue: '.', negate: true }),
  createOption('--clip <what>', { choices: ['paths', 'command'], negate: true }),
  createOption('--kind [kinds...]', { choices: ['a', 'b'], negate: true }),
  createOption('--out-dir <dir>'),
  createOption('-n, --line-numbers'),
  createOption('-p, --plain'),
  createOption('--x <value>'),
]

const read = (line: string, wholeWords = false) => {
  const result = readOptions(line.split(' '), OPTIONS, { wholeWords })
  return { given: told(result.given), errors: result.errors, bareWords: result.bareWords }
}

// what is given, as short as it can be told: the name as written, then the values
function told(given: readonly GivenOption[]): string[][] {
  return given.map(({ rawName, values }) => {
    return [rawName, ...values]
  })
}

const given = (line: string, wholeWords = false) => {
  const { given: entries, errors } = read(line, wholeWords)
  expect(errors, line).toEqual([])
  return entries
}

describe(readOptions.name, () => {
  it('examples', () => {
    expect(() => {
      const { given: entries } = readOptions(['-np', 'src', '--no-text=-x'], OPTIONS)
      assert.deepStrictEqual(
        entries.map(({ option, rawName, isNegated, values }) => {
          return [option.name, rawName, isNegated, values]
        }),
        [
          ['lineNumbers', '-n', false, []],
          ['plain', '-p', false, []],
          ['filepath', '--filepath', false, ['src']],
          ['text', '--no-text', true, ['-x']],
        ],
        'flags'
      )
    }).not.toThrow()
  })

  it('should read a long name of one letter after one dash too', () => {
    expect(given('-x 1 -nx 2')).toEqual([['-x', '1'], ['-n'], ['-x', '2']])
  })

  it('should give nothing of no words', () => {
    expect(readOptions([], OPTIONS)).toEqual({ given: [], bareWords: [], errors: [] })
  })

  it('should give an entry for each flag given together, the last taking the rest of the word or the next', () => {
    expect(given('-nc dir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-ncdir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-nc=dir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-nc -p')).toEqual([['-n'], ['-c'], ['-p']])
  })

  it('should name a long option in kebab-case, however it was written', () => {
    expect(given('--outDir=a --no-outDir=b'.split(' ')[0])).toEqual([['--out-dir', 'a']])
    expect(given('--lineNumbers --no-lineNumbers')).toEqual([['--line-numbers'], ['--no-line-numbers']])
  })

  it('should give a list the words up to the next option, and keep each time it was given', () => {
    expect(given('-t a b --text=c d -t -n -t e')).toEqual([
      ['-t', 'a', 'b'],
      ['--text', 'c', 'd'],
      ['-t'],
      ['-n'],
      ['-t', 'e'],
    ])
  })

  it('should give --no- of a list the words up to the next option, also after a value in its word', () => {
    expect(given('--no-text a b -n')).toEqual([['--no-text', 'a', 'b'], ['-n']])
    expect(given('--no-text=-x b')).toEqual([['--no-text', '-x', 'b']])
    expect(given('--no-text -n')).toEqual([['--no-text'], ['-n']])
    expect(given('--no-include')).toEqual([['--no-include']])
  })

  it('should give --no- of one value none: the word after it is a bare word', () => {
    expect(given('--no-cwd x')).toEqual([['--no-cwd'], ['--filepath', 'x']])
    expect(given('--no-clip x')).toEqual([['--no-clip'], ['--filepath', 'x']])
  })

  it('should give bare words to the option that takes them, where they stand', () => {
    expect(given('a b -n c -f d e -c dir g -- -h -i')).toEqual([
      ['--filepath', 'a', 'b'],
      ['-n'],
      ['--filepath', 'c'],
      ['-f', 'd', 'e'],
      ['-c', 'dir'],
      ['--filepath', 'g'],
      ['--filepath', '-h', '-i'],
    ])
  })

  it('should give bare words apart when no option takes them', () => {
    expect(readOptions(['a', '-n', 'b', '--', '-p'], [OPTIONS[7]])).toMatchObject({
      bareWords: ['a', 'b', '-p'],
      errors: [],
    })
  })

  describe('errors', () => {
    it('should tell them in the order of the words, each option at fault as it was named, and leave it out', () => {
      expect(read('-z --nosuch=1 --no-zz --clip -n=')).toEqual({
        given: [['-n']],
        bareWords: [],
        errors: [
          { word: '-z', message: 'Unknown option -z' },
          { word: '--nosuch', message: 'Unknown option --nosuch' },
          { word: '--no-zz', message: 'Unknown option --no-zz' },
          { word: '--clip', message: 'Option --clip requires a value' },
          { word: '-=', message: 'Unknown option -=' },
        ],
      })
    })

    it('should refuse a value that is not taken', () => {
      expect(read('--plain=1 --no-plain=1 --no-cwd=x').errors).toEqual([
        { word: '--plain', message: 'Option --plain does not take a value: --plain=1' },
        { word: '--no-plain', message: 'Option --no-plain does not take a value: --no-plain=1' },
        { word: '--no-cwd', message: 'Option --no-cwd does not take a value: --no-cwd=x' },
      ])
    })

    it('should refuse --no- of what takes a value without negate', () => {
      expect(read('--no-out-dir').errors).toEqual([
        {
          word: '--no-out-dir',
          message: 'Option --out-dir takes a value and cannot be negated: --no-out-dir',
        },
      ])
    })

    it('should refuse a value that is none of the choices, also one of a list and a bare word', () => {
      expect(read('--clip x --kind a z').errors).toEqual([
        {
          word: '--clip',
          message: 'Invalid option value --clip <what>: Got `x`. Accepted values: [`paths`,`command`]',
        },
        {
          word: '--kind',
          message: 'Invalid option value --kind [kinds...]: Got `a,z`. Accepted values: [`a`,`b`]',
        },
      ])
      const kinds = createOption('--kind [kinds...]', { takesBareWords: true, choices: ['a'] })
      expect(readOptions(['b'], [kinds]).errors).toHaveLength(1)
    })

    it('should not check the choices of what is taken out, nor of an option without a value', () => {
      expect(given('--no-kind z --kind')).toEqual([['--no-kind', 'z'], ['--kind']])
    })

    it('should take no required option that is missing for one', () => {
      expect(readOptions([], [createOption('--name <x>')]).errors).toEqual([])
    })
  })

  describe('wholeWords', () => {
    it('should take an option only as a word of its own, or one with its value', () => {
      expect(given('-t a --text=b c -t=d --no-text --no-cwd --no-text=e -n', true)).toEqual([
        ['-t', 'a'],
        ['--text', 'b', 'c'],
        ['-t', 'd'],
        ['--no-text'],
        ['--no-cwd'],
        ['--no-text', 'e'],
        ['-n'],
      ])
    })

    it('should take every other word for a value or a bare word', () => {
      const words = ['-tname', '--nosuch', '--plain=true', '--no-plain=1', '--no-cwd=x', '--no-out-dir', '--']
      for (const word of [...words, '-np', '-n=1', '-c-', '-', '-z', '']) {
        expect(given(word, true), word).toEqual([['--filepath', word]])
        expect(given(`-t ${word}`, true), word).toEqual([['-t', word]])
        expect(given(`-c ${word}`, true), word).toEqual([['-c', word]])
      }
    })

    it('should end a value at an option, and need one where the option does', () => {
      expect(given('-c -n', true)).toEqual([['-c'], ['-n']])
      expect(read('--out-dir -n', true).errors).toEqual([
        { word: '--out-dir', message: 'Option --out-dir requires a value' },
      ])
    })
  })
})
