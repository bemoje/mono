import { PasswordPrompt } from '../PasswordPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(PasswordPrompt.name, () => {
  it('should be a password prompt', () => {
    expect(new PasswordPrompt('Password?').getData()).toEqual({
      type: 'password',
      name: 'value',
      message: 'Password?',
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const format = (value: string) => value.trim()
    const validate = (value: string) => value.length >= 8
    const prompt = new PasswordPrompt('Password?')
      .onRender(onRender)
      .initial('hunter2')
      .format(format)
      .validate(validate)
    expect(prompt.getData()).toEqual({
      type: 'password',
      name: 'value',
      message: 'Password?',
      onRender,
      initial: 'hunter2',
      format,
      validate,
    })
  })

  it('should return the answer', async () => {
    prompts.inject(['hunter2'])
    expect(await new PasswordPrompt('Password?').run()).toBe('hunter2')
  })

  it('should return the answer as formatted', async () => {
    prompts.inject([' hunter2 '])
    expect(await new PasswordPrompt('Password?').format((value) => value.trim()).run()).toBe('hunter2')
  })
})
