import type { Option } from '../src/types/Option'
import assert from 'node:assert'
import { createOption } from '../src/lib/internal/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '../src/optionValuesOf'
import { readOptions } from '../src/readOptions'
import { writeOptionWords } from '../src/writeOptionWords'

const OPTIONS: readonly Option[] = [
  createOption('-f, --filepath [globs...]', { takesBareWords: true, negate: true }),
  createOption('-t, --text [regexes...]', { negate: true }),
  createOption('-c, --cwd [dir]', { implicitValue: '.', negate: true }),
  createOption('-n, --line-numbers'),
  createOption('-1, --one'),
]

const write = (words: readonly string[], wholeWords = false) => {
  return writeOptionWords(readOptions(words, OPTIONS, { wholeWords }).given)
}

describe(writeOptionWords.name, () => {
  it('examples', () => {
    expect(() => {
      const { given } = readOptions(['foo', '-nc', 'dir', '--text=-x'], OPTIONS)
      assert.deepStrictEqual(
        writeOptionWords(given),
        ['--filepath', 'foo', '-n', '-c', 'dir', '--text=-x'],
        'names'
      )
    }).not.toThrow()
  })

  it('should keep the order, the names and what is undone', () => {
    const words = ['--no-text', 'a', '-t', 'b', 'c', '--no-cwd', '--no-line-numbers', '--line-numbers']
    expect(write(words)).toEqual(words)
  })

  it.each([{ wholeWords: false }, { wholeWords: true }])(
    'should have nothing to write for a name typed in camel case, which is an unknown option, %j',
    (reading) => {
      const options = [...OPTIONS, createOption('--save-preset <name>')]
      const words = ['--lineNumbers', '--no-lineNumbers', '--savePreset=a']
      const { given, errors } = readOptions(words, options, reading)
      expect(
        errors.map(({ message }) => {
          return message
        })
      ).toEqual([
        'Unknown option --lineNumbers. Did you mean --line-numbers?',
        'Unknown option --no-lineNumbers. Did you mean --no-line-numbers?',
        'Unknown option --savePreset. Did you mean --save-preset?',
      ])
      expect(writeOptionWords(given)).toEqual([])
    }
  )

  it('should not write an implicit value', () => {
    expect(write(['-c', '-n'])).toEqual(['-c', '-n'])
  })

  it('should write a value that starts with a dash in one word with the long name', () => {
    expect(write(['--cwd=-d', '-c=-'])).toEqual(['--cwd=-d', '--cwd=-'])
    expect(write(['--text=-x', 'a'])).toEqual(['--text=-x', 'a'])
    expect(write(['--no-text=-x'])).toEqual(['--no-text=-x'])
    expect(write(['-t', 'a', '-'])).toEqual(['-t', 'a', '--text=-'])
    expect(write(['--', '-a', 'b'])).toEqual(['--filepath=-a', 'b'])
  })

  it('should write the long name for a digit, which the option before it would take as its value', () => {
    expect(write(['-c', '--one'])).toEqual(['-c', '--one'])
    expect(write(['-c', '-n1'])).toEqual(['-c', '-n', '--one'])
  })

  it('should name every option by its long flag with long names, and keep all else', () => {
    const words = ['a', '-nc', 'dir', '-1', '-t=-x', '--no-text', 'b', '-c']
    expect(writeOptionWords(readOptions(words, OPTIONS).given, { longNames: true })).toEqual([
      '--filepath',
      'a',
      '--line-numbers',
      '--cwd',
      'dir',
      '--one',
      '--text=-x',
      '--no-text',
      'b',
      '--cwd',
    ])
  })

  it.each([{ longNames: false }, { longNames: true }])(
    'should write words that give the same values when read again, %j',
    (settings) => {
      const lines = [
        ['a', '-n', 'b', '--', '--no-text', '-'],
        ['-t', 'x', '-', '--no-text=-', 'x', '-c=', '--cwd', ''],
        ['--text=-a', '--text=-b', 'c', '--no-filepath'],
        ['-f', 'a', '-t', 'b', '--no-text=-x', 'c', '-n1', '-c', '--no-cwd'],
      ]
      for (const words of lines) {
        const before = optionValuesOf(readOptions(words, OPTIONS).given)
        const written = writeOptionWords(readOptions(words, OPTIONS).given, settings)
        expect(optionValuesOf(readOptions(written, OPTIONS).given), words.join(' ')).toEqual(before)
      }
    }
  )

  it('should write what is typed word by word so that the command line reads it the same', () => {
    const words = ['-tname', '--absolute=true', '-t', '--', '-z']
    const typed = optionValuesOf(readOptions(words, OPTIONS, { wholeWords: true }).given)
    const written = write(words, true)
    expect(written).toEqual(['--filepath=-tname', '--filepath=--absolute=true', '--text=--', '--text=-z'])
    expect(optionValuesOf(readOptions(written, OPTIONS).given)).toEqual(typed)
  })
})
