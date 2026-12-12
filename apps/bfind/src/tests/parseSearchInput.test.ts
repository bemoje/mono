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
    expect(parse('src index.ts')).toEqual({ path: ['src', 'index.ts'] })
  })

  it('should give the words after an option that takes values to it, up to the next option', () => {
    expect(parse('src -f useMemo')).toEqual({ path: ['src'], file: ['useMemo'] })
    expect(parse('-f useMemo src')).toEqual({ file: ['useMemo', 'src'] })
    expect(parse('-e ts json -t ts|js')).toEqual({ ext: ['ts', 'json'], type: ['ts|js'] })
    expect(parse('src -x ^a\\s b$ -f c')).toEqual({ path: ['src'], regex: ['^a\\s', 'b$'], file: ['c'] })
  })

  it('should add the values of an option that is given again to those it has', () => {
    expect(parse('a -p b -f c d -p e')).toEqual({ path: ['a', 'b', 'e'], file: ['c', 'd'] })
  })

  it('should not have an option that is given no value', () => {
    expect(parse('-e -t -f')).toEqual({})
    expect(parse('--path')).toEqual({})
  })

  it('should give one word to an option that takes a single value, and the next to the path', () => {
    expect(parse('-g a b c')).toEqual({ glob: 'a', path: ['b', 'c'] })
    expect(parse('-c dir x')).toEqual({ cwd: 'dir', path: ['x'] })
  })

  it('should give an option that takes a single value its implicit value when no value follows', () => {
    expect(parse('-c')).toEqual({ cwd: '.' })
    expect(parse('x -c')).toEqual({ path: ['x'], cwd: '.' })
    expect(parse('-c -f a')).toEqual({ cwd: '.', file: ['a'] })
    expect(parse('-g -f x')).toEqual({ glob: undefined, file: ['x'] })
  })

  it('should keep the last value of an option that takes a single value', () => {
    expect(parse('a -c b -c d e')).toEqual({ path: ['a', 'e'], cwd: 'd' })
    expect(parse('-c b -c')).toEqual({ cwd: '.' })
  })

  it('should turn a flag on, and off by its negation, and give the words after it to the path', () => {
    expect(parse('-R x')).toEqual({ relative: true, path: ['x'] })
    expect(parse('--no-relative x')).toEqual({ relative: false, path: ['x'] })
    expect(parse('-R --no-relative')).toEqual({ relative: false })
  })

  it('should take a word for an option only when it is one whole', () => {
    for (const word of ['-fname', '--file=x', '--', '-pf', '-z', '--no-file', '--no-cwd']) {
      expect(parse(word), word).toEqual({ path: [word] })
    }
  })

  it('should read every option of a search at once', () => {
    expect(parse('-c . -g src/** -f x|y -e ts -t ts -R p')).toEqual({
      cwd: '.',
      glob: 'src/**',
      file: ['x|y'],
      ext: ['ts'],
      type: ['ts'],
      relative: true,
      path: ['p'],
    })
  })
})
