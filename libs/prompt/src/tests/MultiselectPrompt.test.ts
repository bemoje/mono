import { MultiselectPrompt } from '../MultiselectPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(MultiselectPrompt.name, () => {
  it('should be a multiselect prompt', () => {
    expect(new MultiselectPrompt('Which?').getData()).toEqual({
      type: 'multiselect',
      name: 'value',
      message: 'Which?',
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const format = (value: string) => Number(value)
    const prompt = new MultiselectPrompt('Which?')
      .onRender(onRender)
      .instructions('Space to select')
      .hint('Pick some')
      .warn('Not that one')
      .optionsPerPage(5)
      .min(1)
      .max(2)
      .format(format)
    expect(prompt.getData()).toEqual({
      type: 'multiselect',
      name: 'value',
      message: 'Which?',
      onRender,
      instructions: 'Space to select',
      hint: 'Pick some',
      warn: 'Not that one',
      optionsPerPage: 5,
      min: 1,
      max: 2,
      format,
    })
  })

  it('should show 10 options per page when no number is given', () => {
    expect(new MultiselectPrompt('Which?').optionsPerPage().getData().optionsPerPage).toBe(10)
  })

  describe('choices', () => {
    it('should make a choice of every string, with its index as the value', () => {
      expect(new MultiselectPrompt('Which?').choices(['red', 'blue']).getData().choices).toEqual([
        { title: 'red', value: 0, disabled: false, selected: false, description: '[0] red' },
        { title: 'blue', value: 1, disabled: false, selected: false, description: '[1] blue' },
      ])
    })

    it('should fill in what a given choice leaves out', () => {
      const prompt = new MultiselectPrompt('Which?').choices([
        { title: 'red', description: 'Like a rose' },
        { title: 'blue', disabled: true, selected: true },
      ])
      expect(prompt.getData().choices).toEqual([
        { title: 'red', value: 0, disabled: false, selected: false, description: 'Like a rose' },
        { title: 'blue', value: 1, disabled: true, selected: true, description: '[1] blue' },
      ])
    })
  })

  describe('run', () => {
    it('should return the titles of the selected choices', async () => {
      prompts.inject([[0, 2]])
      expect(await new MultiselectPrompt('Which?').choices(['red', 'blue', 'green']).run()).toEqual([
        'red',
        'green',
      ])
    })

    it('should return them under any name', async () => {
      prompts.inject([[1]])
      expect(await new MultiselectPrompt('Which?').name('colors').choices(['red', 'blue']).run()).toEqual(['blue'])
    })

    it('should find the selected choices by their values if the choices have values of their own', async () => {
      prompts.inject([[20, 10]])
      const prompt = new MultiselectPrompt('Which?').choices([
        { title: 'red', value: 10 },
        { title: 'blue', value: 20 },
      ])
      expect(await prompt.run()).toEqual(['blue', 'red'])
    })

    it('should return undefined if the prompt is cancelled', async () => {
      prompts.inject([new Error('cancelled')])
      expect(await new MultiselectPrompt('Which?').choices(['red', 'blue']).run()).toBeUndefined()
    })

    it('should throw if there are no choices', async () => {
      await expect(new MultiselectPrompt('Which?').run()).rejects.toThrow('Choices are required')
    })
  })
})
