import { SelectPrompt } from '../SelectPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(SelectPrompt.name, () => {
  it('should be a select prompt', () => {
    expect(new SelectPrompt('Which?').getData()).toEqual({ type: 'select', name: 'value', message: 'Which?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const format = (value: string) => Number(value)
    const prompt = new SelectPrompt('Which?')
      .onRender(onRender)
      .hint('Pick one')
      .warn('Not that one')
      .format(format)
    expect(prompt.getData()).toEqual({
      type: 'select',
      name: 'value',
      message: 'Which?',
      onRender,
      hint: 'Pick one',
      warn: 'Not that one',
      format,
    })
  })

  describe('choices', () => {
    it('should make a choice of every string, with its index as the value', () => {
      expect(new SelectPrompt('Which?').choices(['red', 'blue']).getData().choices).toEqual([
        { title: 'red', value: 0, disabled: false, selected: false, description: '[0] red' },
        { title: 'blue', value: 1, disabled: false, selected: false, description: '[1] blue' },
      ])
    })

    it('should fill in what a given choice leaves out', () => {
      const prompt = new SelectPrompt('Which?').choices([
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
    it('should return the title of the selected choice', async () => {
      prompts.inject([1])
      expect(await new SelectPrompt('Which?').choices(['red', 'blue']).run()).toBe('blue')
    })

    it('should return it under any name', async () => {
      prompts.inject([1])
      expect(await new SelectPrompt('Which?').name('color').choices(['red', 'blue']).run()).toBe('blue')
    })

    it('should find the selected choice by its value if the choices have values of their own', async () => {
      prompts.inject([20])
      const prompt = new SelectPrompt('Which?').choices([
        { title: 'red', value: 10 },
        { title: 'blue', value: 20 },
      ])
      expect(await prompt.run()).toBe('blue')
    })

    it('should return undefined if the prompt is cancelled', async () => {
      prompts.inject([new Error('cancelled')])
      expect(await new SelectPrompt('Which?').choices(['red', 'blue']).run()).toBeUndefined()
    })

    it('should throw if there are no choices', async () => {
      await expect(new SelectPrompt('Which?').run()).rejects.toThrow('Choices are required')
    })
  })
})
