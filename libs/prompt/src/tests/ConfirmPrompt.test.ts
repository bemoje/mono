import { ConfirmPrompt } from '../ConfirmPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(ConfirmPrompt.name, () => {
  it('should be a confirm prompt', () => {
    expect(new ConfirmPrompt('Sure?').getData()).toEqual({ type: 'confirm', name: 'value', message: 'Sure?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const prompt = new ConfirmPrompt('Sure?').onRender(onRender).initial(true)
    expect(prompt.getData()).toEqual({ type: 'confirm', name: 'value', message: 'Sure?', onRender, initial: true })
  })

  it('should return the answer', async () => {
    prompts.inject([false])
    expect(await new ConfirmPrompt('Sure?').initial(true).run()).toBe(false)
  })
})
