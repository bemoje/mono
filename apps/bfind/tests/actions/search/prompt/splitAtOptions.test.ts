import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { searchOptions } from '../../../helpers/searchCommand'
import { splitPositionals } from '../../../../src/actions/search/prompt/splitAtOptions'

const split = (line: string) => {
  return splitPositionals(searchOptions, line.split(' ').filter(Boolean))
}

describe(splitPositionals.name, () => {
  it('should give nothing of nothing', () => {
    expect(split('')).toEqual({ positionals: [], rest: [] })
  })

  it('should take the words before any option, after a flag and after the value of an option that takes one', () => {
    expect(split('a b -R c -c dir d')).toEqual({ positionals: ['a', 'b', 'c', 'd'], rest: ['-R', '-c', 'dir'] })
    expect(split('--no-relative a')).toEqual({ positionals: ['a'], rest: ['--no-relative'] })
  })

  it('should leave the values of an option that takes values, up to the next option', () => {
    expect(split('-f a b -t c -R d')).toEqual({ positionals: ['d'], rest: ['-f', 'a', 'b', '-t', 'c', '-R'] })
  })

  it('should keep the order of the rest, and take the same word by where it is, not by what it is', () => {
    expect(split('docs -f docs -R docs')).toEqual({ positionals: ['docs', 'docs'], rest: ['-f', 'docs', '-R'] })
  })

  it('should take an option given no value as one, and a word that is no option as a positional', () => {
    expect(split('-c -f')).toEqual({ positionals: [], rest: ['-c', '-f'] })
    expect(split('-z -fx')).toEqual({ positionals: ['-z', '-fx'], rest: [] })
  })
})
