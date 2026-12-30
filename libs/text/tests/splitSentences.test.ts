import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitSentences } from '../src/splitSentences'

describe(splitSentences.name, () => {
  it('should return an empty array when the input is an empty string', async () => {
    await expect(splitSentences('')).resolves.toEqual([])
  })

  it('should return an array of sentences when the input is a string with multiple sentences', async () => {
    const text = 'This is the first sentence. This is the second sentence. And this is the third one.'
    const expected = ['This is the first sentence.', 'This is the second sentence.', 'And this is the third one.']
    await expect(splitSentences(text)).resolves.toEqual(expected)
  })

  it('should return an array with a single sentence when the input is a string with one sentence', async () => {
    const text = 'This is a single sentence.'
    const expected = ['This is a single sentence.']
    await expect(splitSentences(text)).resolves.toEqual(expected)
  })
})
