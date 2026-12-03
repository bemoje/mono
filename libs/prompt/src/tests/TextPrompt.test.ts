import { TextPrompt } from '../TextPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(TextPrompt.name, () => {
  it('should be a text prompt', () => {
    expect(new TextPrompt('Name?').getData()).toEqual({ type: 'text', name: 'value', message: 'Name?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const validate = (value: string) => value.length > 0
    const prompt = new TextPrompt('Name?').onRender(onRender).initial('Ann').validate(validate).style('password')
    expect(prompt.getData()).toEqual({
      type: 'text',
      name: 'value',
      message: 'Name?',
      onRender,
      initial: 'Ann',
      validate,
      style: 'password',
    })
  })

  it('should use the default style when none is given', () => {
    expect(new TextPrompt('Name?').style().getData().style).toBe('default')
  })

  it('should return the answer', async () => {
    prompts.inject(['Ann'])
    expect(await new TextPrompt('Name?').run()).toBe('Ann')
  })

  it('should return the initial value when nothing is answered', async () => {
    prompts.inject([undefined])
    expect(await new TextPrompt('Name?').initial('Ann').run()).toBe('Ann')
  })
})
