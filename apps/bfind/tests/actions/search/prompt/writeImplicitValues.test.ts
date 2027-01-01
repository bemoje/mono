import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { searchOptions } from '../../../helpers/searchCommand'
import { writeImplicitValues } from '../../../../src/actions/search/prompt/writeImplicitValues'

const write = (...words: string[]) => {
  return writeImplicitValues(words, searchOptions)
}

describe(writeImplicitValues.name, () => {
  it('should write the implicit value after an option that is last or before another option', () => {
    expect(write('-c')).toEqual(['-c', '.'])
    expect(write('x', '--cwd')).toEqual(['x', '--cwd', '.'])
    expect(write('-c', '-A', 'x')).toEqual(['-c', '.', '-A', 'x'])
  })

  it('should write it before a flag written as the uppercase that turns it off', () => {
    expect(write('-c', '--no-line-numbers')).toEqual(['-c', '.', '--no-line-numbers'])
  })

  it('should leave an option that has a value', () => {
    expect(write('-c', 'dir', 'x')).toEqual(['-c', 'dir', 'x'])
  })

  it('should leave an option without an implicit value, and a word that is no option', () => {
    expect(write('-g', '-f', 'x')).toEqual(['-g', '-f', 'x'])
    expect(write('--cwd=.', '-cx')).toEqual(['--cwd=.', '-cx'])
    expect(write()).toEqual([])
  })

  it('should write the implicit value before an option with its value in its word (-c --text=x)', () => {
    expect(write('-c', '--text=x')).toEqual(['-c', '.', '--text=x'])
    expect(write('--cwd', '-t=x')).toEqual(['--cwd', '.', '-t=x'])
  })
})
