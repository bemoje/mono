import { NumberPrompt } from '../NumberPrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(NumberPrompt.name, () => {
  it('should be a number prompt', () => {
    expect(new NumberPrompt('Age?').getData()).toEqual({ type: 'number', name: 'value', message: 'Age?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const validate = (value: number) => value >= 18
    const prompt = new NumberPrompt('Age?')
      .onRender(onRender)
      .initial(30)
      .validate(validate)
      .style('emoji')
      .float(true)
      .round(3)
      .increment(5)
    expect(prompt.getData()).toEqual({
      type: 'number',
      name: 'value',
      message: 'Age?',
      onRender,
      initial: 30,
      validate,
      style: 'emoji',
      float: true,
      round: 3,
      increment: 5,
    })
  })

  it('should use the defaults for the options that are set without a value', () => {
    const prompt = new NumberPrompt('Age?').style().float().round().increment()
    expect(prompt.getData()).toMatchObject({ style: 'default', float: false, round: 2, increment: 1 })
  })

  it('should return the answer', async () => {
    prompts.inject([42])
    expect(await new NumberPrompt('Age?').run()).toBe(42)
  })
})
