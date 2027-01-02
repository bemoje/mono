import type { Option } from '../src/types/Option'
import type { ParsedOption } from '../src/types/ParsedOption'
import assert from 'node:assert'
import { createOption } from '../src/internal/options/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseOptions } from '../src/parseOptions'

const OPTIONS: readonly Option[] = [
  createOption('-f, --filepath [globs...]'),
  createOption('-t, --text [regexes...]'),
  createOption('-i, --include <globs...>'),
  createOption('-c, --cwd [dir]', { implicitValue: '.' }),
  createOption('--clip <what>', { choices: ['paths', 'command'] }),
  createOption('--kind [kinds...]', { choices: ['a', 'b'] }),
  createOption('--out-dir <dir>'),
  createOption('-n, --line-numbers'),
  createOption('-p, --plain'),
  createOption('--x <value>'),
]

const read = (line: string, wholeFlags = false) => {
  const result = parseOptions(line.split(' '), OPTIONS, { wholeFlags })
  return { options: told(result.options), errors: result.errors, args: result.args }
}

// what is given, as short as it can be told: the name as written, then the values
function told(given: readonly ParsedOption[]): string[][] {
  return given.map(({ rawName, values }) => {
    return [rawName, ...values]
  })
}

const given = (line: string, wholeFlags = false) => {
  const { options: entries, errors } = read(line, wholeFlags)
  expect(errors, line).toEqual([])
  return entries
}

describe(parseOptions.name, () => {
  it('examples', () => {
    expect(() => {
      const { options: entries, args } = parseOptions(['-np', 'src', '--no-plain'], OPTIONS)
      assert.deepStrictEqual(args, ['src'], 'arguments')
      assert.deepStrictEqual(
        entries.map(({ option, rawName, isNegated, values }) => {
          return [option.name, rawName, isNegated, values]
        }),
        [
          ['lineNumbers', '-n', false, []],
          ['plain', '-p', false, []],
          ['plain', '--no-plain', true, []],
        ],
        'flags'
      )
    }).not.toThrow()
  })

  it('should read a long name of one letter after one dash too', () => {
    expect(given('-x 1 -nx 2')).toEqual([['-x', '1'], ['-n'], ['-x', '2']])
  })

  it('should give nothing of no words', () => {
    expect(parseOptions([], OPTIONS)).toEqual({ options: [], args: [], errors: [] })
  })

  it('should give an entry for each flag given together, the last taking the rest of the word or the next', () => {
    expect(given('-nc dir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-ncdir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-nc=dir')).toEqual([['-n'], ['-c', 'dir']])
    expect(given('-nc -p')).toEqual([['-n'], ['-c'], ['-p']])
  })

  describe('a long option', () => {
    const errorsOf = (words: string, options = OPTIONS, wholeFlags = false) => {
      return parseOptions(words.split(' '), options, { wholeFlags }).errors.map(({ message }) => {
        return message
      })
    }

    it.each([{ wholeFlags: false }, { wholeFlags: true }])(
      'should be unknown in camel case, and name the declared one, %j',
      ({ wholeFlags }) => {
        expect(errorsOf('--lineNumbers --no-lineNumbers --noLineNumbers --outDir=a', OPTIONS, wholeFlags)).toEqual(
          [
            'Unknown option --lineNumbers. Did you mean --line-numbers?',
            'Unknown option --no-lineNumbers. Did you mean --no-line-numbers?',
            'Unknown option --noLineNumbers. Did you mean --no-line-numbers?',
            'Unknown option --outDir. Did you mean --out-dir?',
          ]
        )
      }
    )

    it('should name one whose long name has digits or capitals', () => {
      const options = [createOption('--base64-text'), createOption('--useTLS')]
      expect(errorsOf('--base64Text --use-tls', options)).toEqual([
        'Unknown option --base64Text. Did you mean --base64-text?',
        'Unknown option --use-tls. Did you mean --useTLS?',
      ])
    })

    it('should name none for what is no option, nor the negation of one that takes a value', () => {
      const options = [createOption('--out-dir <dir>')]
      expect(errorsOf('--noSuch --no-outDir -z', options)).toEqual([
        'Unknown option --noSuch',
        'Unknown option --no-outDir',
        'Unknown option -z',
      ])
    })
  })

  describe('a value that is normalized', () => {
    const upper = (value: string) => {
      if (value === 'bad') {
        throw new Error('It is bad.')
      }
      return value.toUpperCase()
    }
    const options = [
      createOption('-e, --ext [exts...]', { normalizeValue: upper }),
      createOption('-m, --mode <mode>', { choices: ['FAST'], normalizeValue: upper }),
      createOption('-p, --plain <text>'),
    ]
    const read = (words: string, wholeFlags = false) => {
      return parseOptions(words.split(' '), options, { wholeFlags })
    }
    const values = (words: string, wholeFlags = false) => {
      return read(words, wholeFlags).options.map(({ values }) => {
        return values
      })
    }

    it.each([{ wholeFlags: false }, { wholeFlags: true }])(
      'should keep every value given to the option, also in a list, %j',
      ({ wholeFlags }) => {
        expect(values('lone -e a b --ext=c d -p g', wholeFlags)).toEqual([['A', 'B'], ['C', 'D'], ['g']])
      }
    )

    it('should check the choices against it', () => {
      expect(read('-m fast').errors).toEqual([])
      expect(read('-m slow').errors[0].message).toContain('Got `SLOW`')
    })

    it('should name the option and the value that cannot be normalized, and leave that entry out', () => {
      const { options, errors } = read('-e a bad b -p x')
      expect(errors).toEqual([
        { rawName: '-e', message: 'Invalid option value -e, --ext [exts...]: Got `bad`. It is bad.' },
      ])
      expect(
        options.map(({ rawName }) => {
          return rawName
        })
      ).toEqual(['-p'])
    })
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

  it('should give apart the words that are no option nor the value of one, in their order', () => {
    expect(read('a b -n c -f d e -c dir g --no-plain h -- -i -j')).toEqual({
      options: [['-n'], ['-f', 'd', 'e'], ['-c', 'dir'], ['--no-plain']],
      args: ['a', 'b', 'c', 'g', 'h', '-i', '-j'],
      errors: [],
    })
  })

  describe('errors', () => {
    it('should tell them in the order of the words, each option at fault as it was named, and leave it out', () => {
      expect(read('-z --nosuch=1 --no-zz --clip -n=')).toEqual({
        options: [['-n']],
        args: [],
        errors: [
          { rawName: '-z', message: 'Unknown option -z' },
          { rawName: '--nosuch', message: 'Unknown option --nosuch' },
          { rawName: '--no-zz', message: 'Unknown option --no-zz' },
          { rawName: '--clip', message: 'Option --clip requires a value' },
          { rawName: '-=', message: 'Unknown option -=' },
        ],
      })
    })

    it('should refuse a value that is not taken', () => {
      expect(read('--plain=1 --no-plain=1').errors).toEqual([
        { rawName: '--plain', message: 'Option --plain does not take a value: --plain=1' },
        { rawName: '--no-plain', message: 'Option --no-plain does not take a value: --no-plain=1' },
      ])
      expect(read('--no-cwd=x', true).args).toEqual(['--no-cwd=x'])
      expect(read('--no-cwd=x').errors).toEqual([
        { rawName: '--no-cwd', message: 'Option --no-cwd does not take a value: --no-cwd=x' },
      ])
    })

    it.each([{ wholeFlags: false }, { wholeFlags: true }])(
      'should refuse --no- of what takes a value, %j',
      ({ wholeFlags }) => {
        expect(read('--no-out-dir --no-text', wholeFlags).errors).toEqual(
          [
            ['out-dir', '--no-out-dir'],
            ['text', '--no-text'],
          ].map(([long, word]) => {
            return { rawName: word, message: `Option --${long} takes a value and cannot be negated: ${word}` }
          })
        )
      }
    )

    it.each([{ wholeFlags: false }, { wholeFlags: true }])(
      'should read --no- of an option with an implicit value, which takes no word, %j',
      ({ wholeFlags }) => {
        expect(read('--no-cwd x', wholeFlags)).toEqual({
          options: [['--no-cwd']],
          errors: [],
          args: ['x'],
        })
      }
    )

    it('should refuse a value that is none of the choices, also one of a list', () => {
      expect(read('--clip x --kind a z').errors).toEqual([
        {
          rawName: '--clip',
          message: 'Invalid option value --clip <what>: Got `x`. Accepted values: [`paths`,`command`]',
        },
        {
          rawName: '--kind',
          message: 'Invalid option value --kind [kinds...]: Got `a,z`. Accepted values: [`a`,`b`]',
        },
      ])
    })

    it('should not check the choices of an option without a value', () => {
      expect(given('--kind')).toEqual([['--kind']])
    })

    it('should take no required option that is missing for one', () => {
      expect(parseOptions([], [createOption('--name <x>')]).errors).toEqual([])
    })
  })

  describe('wholeFlags', () => {
    it('should take an option only as a word of its own, or one with its value', () => {
      expect(given('-t a --text=b c -t=d --no-plain -n', true)).toEqual([
        ['-t', 'a'],
        ['--text', 'b', 'c'],
        ['-t', 'd'],
        ['--no-plain'],
        ['-n'],
      ])
    })

    it('should take every other word for a value or an argument', () => {
      const words = ['-tname', '--nosuch', '--plain=true', '--no-plain=1', '--']
      for (const word of [...words, '-np', '-n=1', '-c-', '-', '-z', '']) {
        expect(read(word, true).args, word).toEqual([word])
        expect(given(`-t ${word}`, true), word).toEqual([['-t', word]])
        expect(given(`-c ${word}`, true), word).toEqual([['-c', word]])
      }
    })

    it('should end a value at an option, and need one where the option does', () => {
      expect(given('-c -n', true)).toEqual([['-c'], ['-n']])
      expect(read('--out-dir -n', true).errors).toEqual([
        { rawName: '--out-dir', message: 'Option --out-dir requires a value' },
      ])
    })
  })
})
