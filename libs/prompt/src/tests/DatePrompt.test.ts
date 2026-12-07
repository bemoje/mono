import { DatePrompt } from '../DatePrompt'
import type { TLocales } from '../types/TLocales'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'

describe(DatePrompt.name, () => {
  it('should be a date prompt', () => {
    expect(new DatePrompt('When?').getData()).toEqual({ type: 'date', name: 'value', message: 'When?' })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const validate = (value: Date) => value.getTime() > 0
    const initial = new Date('2024-01-02T03:04:05Z')
    const locales: TLocales = {
      months: [
        'januar',
        'februar',
        'marts',
        'april',
        'maj',
        'juni',
        'juli',
        'august',
        'september',
        'oktober',
        'november',
        'december',
      ],
      monthsShort: ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'],
      weekdays: ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'],
      weekdaysShort: ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'],
    }
    const prompt = new DatePrompt('When?')
      .onRender(onRender)
      .initial(initial)
      .validate(validate)
      .locales(locales)
      .mask('YYYY-MM-DD')
    expect(prompt.getData()).toEqual({
      type: 'date',
      name: 'value',
      message: 'When?',
      onRender,
      initial,
      validate,
      locales,
      mask: 'YYYY-MM-DD',
    })
  })

  it('should use a mask with date and time when none is given', () => {
    expect(new DatePrompt('When?').mask().getData().mask).toBe('YYYY-MM-DD HH:mm:ss')
  })

  it('should return the answer as a date', async () => {
    const answer = new Date('2024-01-02T03:04:05Z')
    prompts.inject([answer])
    const result = await new DatePrompt('When?').run()
    expect(result).toBeInstanceOf(Date)
    expect(result).toEqual(answer)
  })

  it('should return it under any name', async () => {
    const answer = new Date('2024-01-02T03:04:05Z')
    prompts.inject([answer])
    expect(await new DatePrompt('When?').name('birthday').run()).toEqual(answer)
  })

  it('should return undefined when the prompt is cancelled, not a date that is not valid', async () => {
    prompts.inject([new Error('cancelled')])
    expect(await new DatePrompt('When?').run()).toBeUndefined()
  })

  it('should make a date of an answer that is not one', async () => {
    prompts.inject(['2024-01-02T03:04:05Z'])
    expect(await new DatePrompt('When?').run()).toEqual(new Date('2024-01-02T03:04:05Z'))
  })
})
