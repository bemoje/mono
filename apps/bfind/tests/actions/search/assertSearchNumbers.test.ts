import { assertSearchNumbers } from '../../../src/actions/search/assertSearchNumbers'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(assertSearchNumbers.name, () => {
  it('should take what is not given, zero, and a size that is not whole', () => {
    expect(() => {
      assertSearchNumbers({})
      assertSearchNumbers({ maxPromptResults: 0, contentSearchMaxSizeMb: 0.5, reindexAfterMinutes: 0 })
    }).not.toThrow()
  })

  it.each([
    [{ maxPromptResults: -1 }, '--max-prompt-results takes no number below zero: Got `-1`.'],
    [{ maxPromptResults: 2.5 }, '--max-prompt-results takes a whole number: Got `2.5`.'],
    [{ contentSearchMaxSizeMb: -1 }, '--content-search-max-size-mb takes no number below zero: Got `-1`.'],
    [{ reindexAfterMinutes: -1 }, '--reindex-after-minutes takes no number below zero: Got `-1`.'],
  ])('should throw for %j', (numbers, message) => {
    expect(() => {
      assertSearchNumbers(numbers)
    }).toThrow(message)
  })
})
