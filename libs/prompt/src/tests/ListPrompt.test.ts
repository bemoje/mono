import { ListPrompt } from '../ListPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(ListPrompt.name, () => {
  it('should be a list prompt', () => {
    expect(new ListPrompt('Keywords?').getData()).toEqual({ type: 'list', name: 'value', message: 'Keywords?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const validate = (value: string) => value.length > 0
    const prompt = new ListPrompt('Keywords?')
      .onRender(onRender)
      .initial('a b')
      .separator(' ')
      .validate(validate)
      .style('invisible')
    expect(prompt.getData()).toEqual({
      type: 'list',
      name: 'value',
      message: 'Keywords?',
      onRender,
      initial: 'a b',
      separator: ' ',
      validate,
      style: 'invisible',
    })
  })

  it('should use the default style when none is given', () => {
    expect(new ListPrompt('Keywords?').style().getData().style).toBe('default')
  })

  it('should return the answer', async () => {
    prompts.inject([['a', 'b']])
    expect(await new ListPrompt('Keywords?').run()).toEqual(['a', 'b'])
  })
})
