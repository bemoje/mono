import { AutocompleteMultiselectPrompt } from '../AutocompleteMultiselectPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(AutocompleteMultiselectPrompt.name, () => {
  it('should be an autocompleteMultiselect prompt that shows 40 choices at once', () => {
    expect(new AutocompleteMultiselectPrompt('Which?').getData()).toEqual({
      type: 'autocompleteMultiselect',
      name: 'value',
      message: 'Which?',
      optionsPerPage: 40,
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const prompt = new AutocompleteMultiselectPrompt('Which?')
      .onRender(onRender)
      .instructions('Space to select')
      .limit(5)
      .hint('Pick some')
      .warn('Not that one')
      .optionsPerPage(7)
      .min(1)
      .max(2)
    expect(prompt.getData()).toEqual({
      type: 'autocompleteMultiselect',
      name: 'value',
      message: 'Which?',
      onRender,
      instructions: 'Space to select',
      hint: 'Pick some',
      warn: 'Not that one',
      optionsPerPage: 7,
      min: 1,
      max: 2,
    })
  })

  it('should set with limit the number of choices that prompts shows at once, optionsPerPage', () => {
    expect(new AutocompleteMultiselectPrompt('Which?').limit(5).getData().optionsPerPage).toBe(5)
  })

  it('should show 10 options per page when no number is given', () => {
    expect(new AutocompleteMultiselectPrompt('Which?').optionsPerPage().getData().optionsPerPage).toBe(10)
  })

  describe('choices', () => {
    it('should make a choice of every string', () => {
      expect(new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue']).getData().choices).toEqual([
        { title: 'red', value: 'red' },
        { title: 'blue', value: 'blue' },
      ])
    })

    it('should give a choice its title as the value', () => {
      const prompt = new AutocompleteMultiselectPrompt('Which?').choices([
        { title: 'red', description: 'Like a rose' },
        { title: 'blue', disabled: true },
      ])
      expect(prompt.getData().choices).toEqual([
        { title: 'red', value: 'red', description: 'Like a rose' },
        { title: 'blue', value: 'blue', disabled: true },
      ])
    })
  })

  it('should return the answer', async () => {
    prompts.inject([['red', 'blue']])
    expect(await new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue', 'green']).run()).toEqual([
      'red',
      'blue',
    ])
  })

  it('should return undefined when the prompt is cancelled', async () => {
    prompts.inject([new Error('cancelled')])
    expect(await new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue']).run()).toBeUndefined()
  })
})
