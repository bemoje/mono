import { InvisiblePrompt } from '../InvisiblePrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(InvisiblePrompt.name, () => {
  it('should be an invisible prompt', () => {
    expect(new InvisiblePrompt('Secret?').getData()).toEqual({
      type: 'invisible',
      name: 'value',
      message: 'Secret?',
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const format = (value: string) => value.trim()
    const validate = (value: string) => value.length > 0
    const prompt = new InvisiblePrompt('Secret?')
      .onRender(onRender)
      .initial('xyz')
      .format(format)
      .validate(validate)
    expect(prompt.getData()).toEqual({
      type: 'invisible',
      name: 'value',
      message: 'Secret?',
      onRender,
      initial: 'xyz',
      format,
      validate,
    })
  })

  it('should return the answer', async () => {
    prompts.inject(['xyz'])
    expect(await new InvisiblePrompt('Secret?').run()).toBe('xyz')
  })

  it('should return the answer as formatted', async () => {
    prompts.inject([' xyz '])
    expect(await new InvisiblePrompt('Secret?').format((value) => value.trim()).run()).toBe('xyz')
  })
})
