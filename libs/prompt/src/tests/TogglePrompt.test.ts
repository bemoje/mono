import { TogglePrompt } from '../TogglePrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(TogglePrompt.name, () => {
  it('should be a toggle prompt', () => {
    expect(new TogglePrompt('Cool mode?').getData()).toEqual({
      type: 'toggle',
      name: 'value',
      message: 'Cool mode?',
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const prompt = new TogglePrompt('Cool mode?').onRender(onRender).initial(true).active('yes').inactive('no')
    expect(prompt.getData()).toEqual({
      type: 'toggle',
      name: 'value',
      message: 'Cool mode?',
      onRender,
      initial: true,
      active: 'yes',
      inactive: 'no',
    })
  })

  it('should use "on" and "off" when no texts are given', () => {
    expect(new TogglePrompt('Cool mode?').active().inactive().getData()).toMatchObject({
      active: 'on',
      inactive: 'off',
    })
  })

  it('should return the answer', async () => {
    prompts.inject([true])
    expect(await new TogglePrompt('Cool mode?').run()).toBe(true)
  })
})
