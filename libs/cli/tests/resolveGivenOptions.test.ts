import type { Option } from '../src/types/Option'
import assert from 'node:assert'
import { createOption } from '../src/lib/internal/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '../src/optionValuesOf'
import { readOptions } from '../src/readOptions'
import { resolveGivenOptions } from '../src/resolveGivenOptions'
import { writeOptionWords } from '../src/writeOptionWords'

const OPTIONS: readonly Option[] = [
  createOption('-f, --filepath [globs...]', { takesBareWords: true }),
  createOption('-e, --ext [exts...]'),
  createOption('-c, --cwd [dir]', { implicitValue: '.' }),
  createOption('--open [launch]', { implicitValue: '' }),
  createOption('--clip <what>'),
  createOption('-n, --line-numbers'),
  createOption('-1, --one'),
  createOption('--color', { defaultValue: true }),
  createOption('--debug', { env: 'DEBUG' }),
  createOption('--constructor [words...]'),
  createOption('--size [n]', { type: 'number', defaultValue: 1, implicitValue: 2 }),
]

const given = (words: readonly string[]) => {
  return readOptions(words, OPTIONS).given
}

const resolved = (
  words: readonly string[],
  before: readonly string[] = [],
  settings: { longNames?: boolean } = {}
) => {
  return writeOptionWords(resolveGivenOptions(given(words), OPTIONS, { before: given(before) }), settings)
}

const NAMINGS = [{ longNames: false }, { longNames: true }] as const

// What the words say: what ends off is not given, unless it can be on without
// being given, and a value that is twice in a list is there once
const saidBy = (words: readonly string[], before: readonly string[] = []) => {
  const values = optionValuesOf([...given(before), ...given(words)])
  return Object.fromEntries(
    Object.entries(values)
      .filter(([name, value]) => {
        return (value !== false && value !== undefined) || ['color', 'debug', 'size'].includes(name)
      })
      .map(([name, value]) => {
        return [name, Array.isArray(value) ? [...new Set<string | number>(value)] : value]
      })
  )
}

const WORDS = [
  ...['a', 'b', '-', '-x', '-3', '', '.', 'a b', '--', '-f', '-e', '-c', '--cwd=.', '--cwd=-d', '-c='],
  ...['--open', '--open=', '--clip=-y', '--clip', '-n', '--no-line-numbers', '--color', '--no-color'],
  ...['--debug', '--no-debug', '--one', '-n1', '--constructor', '--filepath=-a', '--ext=a'],
  ...['--no-cwd', '--no-open', '--size', '--size=3.50', '--no-size', '2'],
] as const

/** Lines of words, the same each run: by a generator that starts from the seed. */
function generatedLines(count: number, seed = 1): string[][] {
  const next = (below: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % below
  }
  return Array.from({ length: count }, () => {
    return Array.from({ length: 1 + next(8) }, () => {
      return WORDS[next(WORDS.length)]
    })
  })
}

describe(resolveGivenOptions.name, () => {
  it('examples', () => {
    expect(() => {
      const words = ['a', '-e', 'ts', 'tsx', '-c', 'x', '-e', 'ts', '--cwd', 'y', 'b']
      assert.deepStrictEqual(resolved(words), ['-f', 'a', 'b', '-e', 'ts', 'tsx', '-c', 'y'], 'shortest')
    }).not.toThrow()
  })

  it('should have nothing for nothing given', () => {
    expect(resolveGivenOptions([], OPTIONS)).toEqual([])
  })

  it('should give one entry for each option, in the order of the options, named by its short flag', () => {
    const entries = resolveGivenOptions(given(['--line-numbers', '--ext', 'a', '--clip', 'c']), OPTIONS)
    expect(
      entries.map(({ rawName, isNegated, values }) => {
        return { rawName, isNegated, values }
      })
    ).toEqual([
      { rawName: '-e', isNegated: false, values: ['a'] },
      { rawName: '--clip', isNegated: false, values: ['c'] },
      { rawName: '-n', isNegated: false, values: [] },
    ])
    expect(entries[0].option).toBe(OPTIONS[1])
  })

  it('should keep the later of two values', () => {
    expect(resolved(['--clip', 'a', '--clip', 'b'])).toEqual(['--clip', 'b'])
  })

  it('should have no value of a list twice', () => {
    expect(resolved(['-e', 'b', 'a', 'b', '-e', 'a', 'c'])).toEqual(['-e', 'b', 'a', 'c'])
  })

  it('should keep a list that is given without values', () => {
    expect(resolved(['-e'])).toEqual(['-e'])
    expect(resolved(['-e', '-e', 'a', '-e'])).toEqual(['-e', 'a'])
  })

  it('should leave out a flag that ends off', () => {
    expect(resolved(['-n', '--no-line-numbers'])).toEqual([])
    expect(resolved(['--no-line-numbers'])).toEqual([])
    expect(resolved(['--no-line-numbers', '-n'])).toEqual(['-n'])
  })

  it('should turn off a flag that can be on without being given', () => {
    expect(resolved(['--color', '--no-color'])).toEqual(['--no-color'])
    expect(resolved(['--no-debug'])).toEqual(['--no-debug'])
  })

  it('should leave out an implicit value, also one that is written', () => {
    expect(resolved(['-c', '.'])).toEqual(['-c'])
    expect(resolved(['--open='])).toEqual(['--open'])
    expect(resolved(['--open', 'x'])).toEqual(['--open', 'x'])
  })

  it('should write the long name for a digit', () => {
    expect(resolved(['--one'])).toEqual(['--one'])
  })

  it('should hold an option named as a property of every object', () => {
    expect(resolved(['--constructor', 'a'])).toEqual(['--constructor', 'a'])
  })

  it('should leave out an option that is not among those told', () => {
    const entries = resolveGivenOptions(given(['-n', '-e', 'a']), [OPTIONS[1]])
    expect(writeOptionWords(entries)).toEqual(['-e', 'a'])
  })

  it('should take an option for the one told by its name', () => {
    const other = createOption('-x, --ext [exts...]')
    expect(writeOptionWords(resolveGivenOptions(given(['-e', 'a']), [other]))).toEqual(['-x', 'a'])
  })

  it('should not change what it is given', () => {
    const entries = given(['-e', 'a', 'a', '-e', 'b'])
    const before = structuredClone(entries)
    resolveGivenOptions(entries, OPTIONS)
    expect(entries).toEqual(before)
  })

  it('should be written with the long flag of each option with long names', () => {
    const words = ['-e', 'a', '-c', 'b', '-n', 'x']
    expect(resolved(words, ['--clip', 'c'], { longNames: true })).toEqual([
      '--filepath',
      'x',
      '--ext',
      'a',
      '--cwd',
      'b',
      '--clip',
      'c',
      '--line-numbers',
    ])
  })

  it('should say that an option with a value is off only where it would else be on', () => {
    expect(resolved(['--no-cwd'])).toEqual([])
    expect(resolved(['--cwd', 'a', '--no-cwd'])).toEqual([])
    expect(resolved(['--no-size'])).toEqual(['--no-size'])
    expect(resolved(['--no-size', '--size', '3'])).toEqual(['--size', '3'])
    expect(resolved(['--no-open'], ['--open'])).toEqual(['--no-open'])
    expect(resolved(['--no-open'], ['--no-open'])).toEqual([])
  })

  it('should write a number as its word, and none for its implicit value', () => {
    expect(resolved(['--size=3.50'])).toEqual(['--size', '3.5'])
    expect(resolved(['--size=-3'])).toEqual(['--size=-3'])
    expect(resolved(['--size', '2.0'])).toEqual(['--size'])
  })

  it('should not put the default of a list that adds in what it writes', () => {
    const list = createOption('--add [x...]', { addsToDefault: true, defaultValue: ['a'] })
    const entries = readOptions(['--add', 'b', 'a', 'b'], [list]).given
    expect(writeOptionWords(resolveGivenOptions(entries, [list]))).toEqual(['--add', 'b', 'a'])
  })

  it.each(NAMINGS)('should write words that say the same options when read again, %j', (settings) => {
    for (const words of generatedLines(5000)) {
      const read = readOptions(resolved(words, [], settings), OPTIONS)
      expect(read.errors, words.join(' ')).toEqual([])
      expect(read.bareWords).toEqual([])
      expect(optionValuesOf(read.given), words.join(' ')).toEqual(saidBy(words))
    }
  })

  describe('with a list read before it', () => {
    it('should say what it gives and is still there as any other', () => {
      expect(resolved([], ['-e', 'ts', '--clip', 'a', '-n'])).toEqual(['-e', 'ts', '--clip', 'a', '-n'])
      expect(resolved(['-e', 'md'], ['-e', 'ts'])).toEqual(['-e', 'ts', 'md'])
    })

    it('should turn off a flag that it turns on', () => {
      expect(resolved(['--no-line-numbers'], ['-c', '-n'])).toEqual(['-c', '--no-line-numbers'])
    })

    it('should say nothing of a flag that ends off and it does not turn on', () => {
      expect(resolved(['--no-line-numbers'], ['-c'])).toEqual(['-c'])
      expect(resolved(['--no-line-numbers'], ['--no-line-numbers'])).toEqual([])
    })

    it.each(NAMINGS)('should write words that say the same options when read after it again, %j', (settings) => {
      const befores = generatedLines(5000, 2)
      for (const [i, words] of generatedLines(5000).entries()) {
        const before = befores[i]
        const line = `${before.join(' ')} | ${words.join(' ')}`
        const written = resolved(words, before, settings)
        expect(readOptions(written, OPTIONS).errors, line).toEqual([])
        expect(readOptions(written, OPTIONS).bareWords, line).toEqual([])
        expect(saidBy(written, before), line).toEqual(saidBy(words, before))
      }
    })
  })

  it('should write no more words than were given', () => {
    for (const words of generatedLines(5000)) {
      const written = writeOptionWords(given(words))
      expect(resolved(words).join(' ').length, words.join(' ')).toBeLessThanOrEqual(written.join(' ').length)
    }
  })
})
