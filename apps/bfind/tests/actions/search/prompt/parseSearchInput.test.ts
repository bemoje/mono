import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseSearchInput } from '../../../../src/actions/search/prompt/parseSearchInput'
import { searchOptions } from '../../../helpers/searchCommand'
import { splitWords } from '../../../../src/util/splitWords'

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
    expect(parse('-e ts .json !css')).toEqual({ ext: ['ts', '.json', '!css'] })
    expect(parse('src -t ^a\\s b$ -b test *.md')).toEqual({
      filepath: ['src'],
      text: ['^a\\s', 'b$'],
      basename: ['test', '*.md'],
    })
  })

  it('should add the values of an option that is given again to those it has', () => {
    expect(parse('a -f b -t c d -f e')).toEqual({ filepath: ['a', 'b', 'e'], text: ['c', 'd'] })
  })

  it('should not have an option that is given no value', () => {
    expect(parse('-e -t -b')).toEqual({})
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
    expect(parse('-A x')).toEqual({ absolute: true, filepath: ['x'] })
    expect(parse('--no-absolute x')).toEqual({ absolute: false, filepath: ['x'] })
    expect(parse('-A --no-absolute')).toEqual({ absolute: false })
  })

  it('should turn a flag off by --no-, and let the later one win', () => {
    expect(parse('-i')).toEqual({ interactive: true })
    expect(parse('--no-interactive x')).toEqual({ interactive: false, filepath: ['x'] })
    expect(parse('-n --no-line-numbers')).toEqual({ lineNumbers: false })
    expect(parse('--no-line-numbers -n')).toEqual({ lineNumbers: true })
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

  it('should read --option=value and -o=value as the option and its value, also one that starts with a dash', () => {
    expect(parse('--text=name -c=dir x')).toEqual({ text: ['name'], cwd: 'dir', filepath: ['x'] })
    expect(parse('-t=-x y --ext=--z')).toEqual({ text: ['-x', 'y'], ext: ['--z'] })
    expect(parse('--text=a=b')).toEqual({ text: ['a=b'] })
    expect(parse('--cwd= x')).toEqual({ cwd: '', filepath: ['x'] })
  })

  it('should take a flag with a value, as --absolute=true, for a glob', () => {
    expect(parse('--absolute=true -i=1')).toEqual({ filepath: ['--absolute=true', '-i=1'] })
  })

  it('should read each list of words on its own, and let what a later one says win', () => {
    expect(
      parseSearchInput(searchOptions, ['-t', 'a', '-A', '-c', 'y'], ['src', '--no-absolute', '-c', 'x'])
    ).toEqual({
      text: ['a'],
      filepath: ['src'],
      absolute: false,
      cwd: 'x',
    })
  })

  it('should read every option of a search at once', () => {
    expect(parse('-c . -b !*.md -t x|y -e ts !.json -A p')).toEqual({
      cwd: '.',
      basename: ['!*.md'],
      text: ['x|y'],
      ext: ['ts', '!.json'],
      absolute: true,
      filepath: ['p'],
    })
  })
})
