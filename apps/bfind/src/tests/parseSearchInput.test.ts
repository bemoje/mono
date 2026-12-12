import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseSearchInput } from '../actions/search/prompt/parseSearchInput'
import { searchOptions } from './helpers/searchCommand'
import { splitWords } from '../util/splitWords'

const parse = (input: string) => {
  return parseSearchInput(searchOptions, splitWords(input))
}

describe(parseSearchInput.name, () => {
  it('should read nothing from nothing', () => {
    expect(parse('')).toEqual({})
  })

  it('should read a word after no option as a term of the path', () => {
    expect(parse('src index.ts')).toEqual({ filepath: ['src', 'index.ts'] })
  })

  it('should give the words after an option that takes values to it, up to the next option', () => {
    expect(parse('src -t useMemo')).toEqual({ filepath: ['src'], text: ['useMemo'] })
    expect(parse('-t useMemo src')).toEqual({ text: ['useMemo', 'src'] })
    expect(parse('-e ts .json -E css .md')).toEqual({ ext: ['ts', '.json'], ignoreExt: ['css', '.md'] })
    expect(parse('src -t ^a\\s b$ -F test *.md')).toEqual({
      filepath: ['src'],
      text: ['^a\\s', 'b$'],
      ignoreFilepath: ['test', '*.md'],
    })
  })

  it('should add the values of an option that is given again to those it has', () => {
    expect(parse('a -f b -t c d -f e')).toEqual({ filepath: ['a', 'b', 'e'], text: ['c', 'd'] })
  })

  it('should not have an option that is given no value', () => {
    expect(parse('-e -t -F -E')).toEqual({})
    expect(parse('--filepath')).toEqual({})
  })

  it('should give one word to an option that takes a single value, and the next to the path', () => {
    expect(parse('-c dir x')).toEqual({ cwd: 'dir', filepath: ['x'] })
  })

  it('should give an option that takes a single value its implicit value when no value follows', () => {
    expect(parse('-c')).toEqual({ cwd: '.' })
    expect(parse('x -c')).toEqual({ filepath: ['x'], cwd: '.' })
    expect(parse('-c -t a')).toEqual({ cwd: '.', text: ['a'] })
  })

  it('should keep the last value of an option that takes a single value', () => {
    expect(parse('a -c b -c d e')).toEqual({ filepath: ['a', 'e'], cwd: 'd' })
    expect(parse('-c b -c')).toEqual({ cwd: '.' })
  })

  it('should turn a flag on, and off by its negation, and give the words after it to the path', () => {
    expect(parse('-R x')).toEqual({ relative: true, filepath: ['x'] })
    expect(parse('--no-relative x')).toEqual({ relative: false, filepath: ['x'] })
    expect(parse('-R --no-relative')).toEqual({ relative: false })
  })

  it('should take a word for an option only when it is one whole', () => {
    for (const word of [
      '-tname',
      '--file=x',
      '--',
      '-ft',
      '-z',
      '-g',
      '-x',
      '-p',
      '-P',
      '-s',
      '-T',
      '--type',
      '--no-file',
      '--no-cwd',
    ]) {
      expect(parse(word), word).toEqual({ filepath: [word] })
    }
  })

  it('should read every option of a search at once', () => {
    expect(parse('-c . -F dist/** -t x|y -e ts .md -E .json -R p')).toEqual({
      cwd: '.',
      ignoreFilepath: ['dist/**'],
      text: ['x|y'],
      ext: ['ts', '.md'],
      ignoreExt: ['.json'],
      relative: true,
      filepath: ['p'],
    })
  })
})
