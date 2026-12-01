import { AutocompleteMultiselectPrompt } from './AutocompleteMultiselectPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'
import { suggestDefault } from '../suggest/suggestDefault'

describe(AutocompleteMultiselectPrompt.name, () => {
  it('should be an autocompleteMultiselect prompt that filters with suggestDefault and shows 40 results', () => {
    expect(new AutocompleteMultiselectPrompt('Which?').getData()).toEqual({
      type: 'autocompleteMultiselect',
      name: 'value',
      message: 'Which?',
      suggest: suggestDefault,
      limit: 40,
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const suggest = async () => []
    const prompt = new AutocompleteMultiselectPrompt('Which?')
      .onRender(onRender)
      .initial(1)
      .instructions('Space to select')
      .limit(5)
      .hint('Pick some')
      .warn('Not that one')
      .optionsPerPage(7)
      .min(1)
      .max(2)
      .suggest(suggest)
    expect(prompt.getData()).toEqual({
      type: 'autocompleteMultiselect',
      name: 'value',
      message: 'Which?',
      onRender,
      initial: 1,
      instructions: 'Space to select',
      limit: 5,
      hint: 'Pick some',
      warn: 'Not that one',
      optionsPerPage: 7,
      min: 1,
      max: 2,
      suggest,
    })
  })

  it('should show 10 options per page when no number is given', () => {
    expect(new AutocompleteMultiselectPrompt('Which?').optionsPerPage().getData().optionsPerPage).toBe(10)
  })

  describe('choices', () => {
    it('should make a choice of every string, after a first choice that selects nothing', () => {
      expect(new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue']).getData().choices).toEqual([
        { title: '>>', value: '' },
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
        { title: '>>', value: '' },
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

  it('should leave the first choice, which selects nothing, out of the answer', async () => {
    prompts.inject([['', 'red']])
    expect(await new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue']).run()).toEqual(['red'])
  })

  it('should return undefined when the prompt is cancelled', async () => {
    prompts.inject([new Error('cancelled')])
    expect(await new AutocompleteMultiselectPrompt('Which?').choices(['red', 'blue']).run()).toBeUndefined()
  })
})
