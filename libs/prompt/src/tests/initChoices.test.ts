import type { Choice } from 'prompts'
import type { ChoiceMeta } from '../types/ChoiceMeta'
import type { FsChoiceMeta } from '../types/FsChoiceMeta'
import type { PromptObject } from 'prompts'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { initChoices } from '../initChoices'
import { it } from 'vitest'

describe(initChoices.name, () => {
  const createPrompt = (): PromptObject => {
    return { type: 'autocomplete', name: 'value' }
  }

  it('should give every choice its index, the words of its title and the title itself', () => {
    const choices: Choice[] = [{ title: 'apple pie' }, { title: 'cherry', description: 'A fruit' }]
    const result = initChoices<ChoiceMeta>(createPrompt(), choices)
    expect(result.map((choice) => choice.meta)).toEqual([
      { index: 0, words: ['apple', 'pie'], origTitle: 'apple pie' },
      { index: 1, words: ['cherry'], origTitle: 'cherry' },
    ])
  })

  it('should return the given choices themselves', () => {
    const choices: Choice[] = [{ title: 'apple pie' }, { title: 'cherry' }]
    const result = initChoices<ChoiceMeta>(createPrompt(), choices)
    expect(result).toHaveLength(2)
    expect(result[0]).toBe(choices[0])
    expect(result[1]).toBe(choices[1])
  })

  it('should not show the meta data as a property of the choice', () => {
    const choices: Choice[] = [{ title: 'apple pie' }]
    initChoices<ChoiceMeta>(createPrompt(), choices)
    expect(choices).toEqual([{ title: 'apple pie' }])
    expect(Object.keys(choices[0])).toEqual(['title'])
  })

  it('should mark a choice as a directory if its description starts with "[]"', () => {
    const choices: Choice[] = [
      { title: 'src', description: '[] A directory' },
      { title: 'index.ts', description: 'A file' },
    ]
    const result = initChoices<FsChoiceMeta>(createPrompt(), choices)
    expect(result[0].meta).toEqual({ index: 0, words: ['src'], origTitle: 'src', isDir: true })
    expect(result[1].meta).toEqual({ index: 1, words: ['index.ts'], origTitle: 'index.ts' })
  })

  it('should give the choices their original titles back when called again for the same prompt', () => {
    const prompt = createPrompt()
    const choices: Choice[] = [{ title: 'apple pie' }]
    const [first] = initChoices<ChoiceMeta>(prompt, choices)
    const { meta } = first
    first.title = 'highlighted'

    const [second] = initChoices<ChoiceMeta>(prompt, choices)
    expect(second.title).toBe('apple pie')
    // The meta data is made once for a prompt, not on every call.
    expect(second.meta).toBe(meta)
  })

  it('should keep the titles first given when the choices go to a prompt again, as on a second run', () => {
    const choices: Choice[] = [{ title: 'apple pie' }]
    initChoices<ChoiceMeta>(createPrompt(), choices)[0].title = 'highlighted'
    const [again] = initChoices<ChoiceMeta>(createPrompt(), choices)
    expect(again.title).toBe('apple pie')
    expect(again.meta.origTitle).toBe('apple pie')
  })

  it('should give a choice added later its meta data too', () => {
    const prompt = createPrompt()
    const choices: Choice[] = [{ title: 'apple pie' }]
    initChoices<ChoiceMeta>(prompt, choices)
    choices.push({ title: 'cherry' })
    expect(initChoices<ChoiceMeta>(prompt, choices)[1].meta).toEqual({
      index: 1,
      words: ['cherry'],
      origTitle: 'cherry',
    })
  })
})
