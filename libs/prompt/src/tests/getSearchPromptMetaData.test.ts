import { PROMPT_META_DATA } from '../PROMPT_META_DATA'
import { createSearchPromptObject } from '../createSearchPromptObject'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getSearchPromptMetaData } from '../getSearchPromptMetaData'
import { it } from 'vitest'

describe(getSearchPromptMetaData.name, () => {
  it('should return the meta data of a search prompt object', () => {
    const prompt = createSearchPromptObject('search', ['>>', 'apple'], {})
    expect(getSearchPromptMetaData(prompt)).toBe(PROMPT_META_DATA.get(prompt))
    expect(getSearchPromptMetaData(prompt)).toEqual({
      originalInput: '',
      input: '',
      inputAfterStop: '',
      keywords: [],
      result: [],
    })
  })

  it('should throw for a prompt object that is not a search prompt', () => {
    expect(() => getSearchPromptMetaData({ type: 'text', name: 'value' })).toThrow('Prompt meta data not found.')
  })
})
