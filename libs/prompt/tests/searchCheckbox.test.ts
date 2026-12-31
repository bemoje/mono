import { describe } from 'vitest'
import { expect } from 'vitest'
import figures from '@inquirer/figures'
import { it } from 'vitest'
import { render } from '@inquirer/testing'
import { searchCheckbox } from '../src/searchCheckbox'

const TASKS = [
  { value: 'eslint', description: 'Lint the code' },
  { value: 'typecheck', checked: true },
  'test',
  { value: 'test-coverage', name: 'test coverage', short: 'coverage' },
  { value: 'off', disabled: 'not now' },
  { value: 'gone', disabled: true },
] as const

describe('searchCheckbox', () => {
  it('should list every choice, with those checked from the start, and the description of the one at the cursor', async () => {
    const { getScreen } = await render(searchCheckbox, { message: 'Tasks?', choices: TASKS })
    const screen = getScreen()
    expect(screen).toContain('? Tasks?')
    expect(screen).toContain(`${figures.pointer}${figures.circle} eslint`)
    expect(screen).toContain(` ${figures.circleFilled} typecheck`)
    expect(screen).toContain(` ${figures.circle} off not now`)
    expect(screen).toContain(` ${figures.circle} gone (disabled)`)
    expect(screen).toContain('Lint the code')
    expect(screen).toContain('tab check')
  })

  it('should narrow the choices to what is typed, and check with tab the one at the cursor', async () => {
    const { answer, events, getScreen } = await render(searchCheckbox, { message: 'Tasks?', choices: TASKS })
    events.type('test')
    expect(getScreen()).toContain('? Tasks? test')
    expect(getScreen()).not.toContain('eslint')
    events.keypress('down')
    events.keypress('tab')
    expect(getScreen()).toContain(`${figures.pointer}${figures.circleFilled} test coverage`)
    events.keypress('up')
    expect(getScreen()).toContain(`${figures.pointer}${figures.circle} test`)
    events.keypress('enter')
    expect(await answer).toEqual(['typecheck', 'test-coverage'])
    expect(getScreen()).toBe(`${figures.tick} Tasks? typecheck, coverage`)
  })

  it('should uncheck with tab a choice that is checked, and leave a disabled one alone', async () => {
    const { answer, events } = await render(searchCheckbox, { message: 'Tasks?', choices: TASKS })
    events.type('type')
    events.keypress('tab')
    events.type(' ')
    for (const key of ['backspace', 'backspace', 'backspace', 'backspace', 'backspace']) {
      events.keypress(key)
    }
    events.type('off')
    events.keypress('tab')
    events.keypress('enter')
    expect(await answer).toEqual([])
  })

  it('should say so when no choice has every word typed', async () => {
    const { events, getScreen } = await render(searchCheckbox, { message: 'Tasks?', choices: TASKS })
    events.type('plum')
    expect(getScreen()).toContain('No choice has every word typed.')
    events.keypress('down')
    events.keypress('tab')
    expect(getScreen()).toContain('? Tasks? plum')
  })

  it('should refuse to submit nothing checked when one is required', async () => {
    const { answer, events, getScreen } = await render(searchCheckbox, {
      message: 'Tasks?',
      choices: ['a', 'b'],
      required: true,
    })
    events.keypress('enter')
    expect(getScreen()).toContain('Check at least one choice.')
    events.keypress('tab')
    expect(getScreen()).not.toContain('Check at least one choice.')
    events.keypress('enter')
    expect(await answer).toEqual(['a'])
  })

  it('should show as many choices as the page size, around the cursor', async () => {
    const choices = Array.from({ length: 20 }, (_, index) => {
      return `choice ${index}`
    })
    const { events, getScreen } = await render(searchCheckbox, { message: 'Which?', choices, pageSize: 5 })
    expect(getScreen()).toContain('choice 4')
    expect(getScreen()).not.toContain('choice 5')
    for (let index = 0; index < 10; index++) {
      events.keypress('down')
    }
    // A key that changes nothing typed leaves the cursor where it is
    events.keypress('right')
    expect(getScreen()).toContain(`${figures.pointer}${figures.circle} choice 10`)
    expect(getScreen()).not.toContain('choice 7')
    expect(getScreen()).not.toContain('choice 13')
  })
})
