import { describe } from 'vitest'
import { expect } from 'vitest'
import { isOptionWord } from '../../src/util/isOptionWord'
import { it } from 'vitest'
import { searchOptions } from '../helpers/searchCommand'

const option = (name: string) => {
  return searchOptions.find((candidate) => {
    return candidate.name === name
  })!
}

describe(isOptionWord.name, () => {
  it('should be the option written long or short', () => {
    expect(isOptionWord('--filepath', option('filepath'))).toBe(true)
    expect(isOptionWord('-f', option('filepath'))).toBe(true)
  })

  it('should not be a word that only starts as the option, or is another option', () => {
    for (const word of ['-fx', '--filepath=x', '--filepaths', '--file', 'filepath', '-F', '-p', '']) {
      expect(isOptionWord(word, option('filepath')), word).toBe(false)
    }
  })

  it('should not take a single dash for an option without a short flag', () => {
    expect(isOptionWord('-', { ...option('filepath'), short: undefined })).toBe(false)
    expect(isOptionWord('-undefined', { ...option('filepath'), short: undefined })).toBe(false)
  })
})
