import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { positionalsOf } from '../../../../src/actions/search/prompt/splitAtOptions'
import { searchOptions } from '../../../helpers/searchCommand'

const positionals = (line: string) => {
  return positionalsOf(searchOptions, line.split(' ').filter(Boolean))
}

describe(positionalsOf.name, () => {
  it('should give nothing of nothing', () => {
    expect(positionals('')).toEqual([])
  })

  it('should take the words before any option, after a flag and after the value of an option that takes one', () => {
    expect(positionals('a b -R c -c dir d')).toEqual(['a', 'b', 'c', 'd'])
    expect(positionals('--no-relative a')).toEqual(['a'])
  })

  it('should leave the values of an option that takes values, up to the next option', () => {
    expect(positionals('-f a b -t c -R d')).toEqual(['d'])
  })

  it('should take the same word by where it is, not by what it is', () => {
    expect(positionals('docs -f docs -R docs')).toEqual(['docs', 'docs'])
  })

  it('should take an option given no value as one, and a word that is no option as a positional', () => {
    expect(positionals('-c -f')).toEqual([])
    expect(positionals('-z -fx')).toEqual(['-z', '-fx'])
  })

  it('should take the words after an option with its value in its word (--cwd=dir) for positionals', () => {
    expect(positionals('--cwd=dir a -c=d b')).toEqual(['a', 'b'])
    expect(positionals('--text=x a b')).toEqual([])
  })
})
