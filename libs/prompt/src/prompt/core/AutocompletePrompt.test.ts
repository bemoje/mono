import { AutocompletePrompt } from './AutocompletePrompt'
import { KEY } from '../../internal/createTestTerminal'
import { createTestTerminal } from '../../internal/createTestTerminal'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { suggestDefault } from '../suggest/suggestDefault'

describe(AutocompletePrompt.name, () => {
  it('should be an autocomplete prompt that filters with suggestDefault and shows 40 results', () => {
    expect(new AutocompletePrompt('Which?').getData()).toEqual({
      type: 'autocomplete',
      name: 'value',
      message: 'Which?',
      suggest: suggestDefault,
      limit: 40,
    })
  })

  it('should set its options', () => {
    const onRender = () => {}
    const suggest = async () => []
    const format = (value: string) => value.trim()
    const prompt = new AutocompletePrompt('Which?')
      .onRender(onRender)
      .initial('red')
      .clearFirst(true)
      .limit(5)
      .fallback('Nothing found')
      .hint('Type to filter')
      .warn('Not that one')
      .min(1)
      .max(2)
      .suggest(suggest)
      .format(format)
      .style('emoji')
    expect(prompt.getData()).toEqual({
      type: 'autocomplete',
      name: 'value',
      message: 'Which?',
      onRender,
      initial: 'red',
      clearFirst: true,
      limit: 5,
      fallback: 'Nothing found',
      hint: 'Type to filter',
      warn: 'Not that one',
      min: 1,
      max: 2,
      suggest,
      format,
      style: 'emoji',
    })
  })

  it('should use the default style when none is given', () => {
    expect(new AutocompletePrompt('Which?').style().getData().style).toBe('default')
  })

  describe('choices', () => {
    it('should make a choice of every string, after a first choice that selects nothing', () => {
      expect(new AutocompletePrompt('Which?').choices(['red', 'blue']).getData().choices).toEqual([
        { title: '>>', value: '' },
        { title: 'red', value: 'red' },
        { title: 'blue', value: 'blue' },
      ])
    })

    it('should give a choice its title as the value', () => {
      const prompt = new AutocompletePrompt('Which?').choices([
        { title: 'red', description: 'Like a rose' },
        { title: 'blue', disabled: true },
      ])
      expect(prompt.getData().choices).toEqual([
        { title: '>>', value: '' },
        { title: 'red', value: 'red', description: 'Like a rose' },
        { title: 'blue', value: 'blue', disabled: true },
      ])
    })
  })

  describe('run', () => {
    it('should list the choices that match what is typed first, and return the selected one', async () => {
      const { stdin, stdout, press } = createTestTerminal()
      const answer = new AutocompletePrompt('Which?')
        .choices(['apple pie', 'cherry', 'pineapple'])
        .stdin(stdin)
        .stdout(stdout)
        .run()

      await press('pine')
      // The first choice selects nothing, the one below it is the best match.
      await press(KEY.down)
      await press(KEY.enter)

      expect(await answer).toBe('pineapple')
    })

    it('should return an empty string when the first choice, which selects nothing, is selected', async () => {
      const { stdin, stdout, press } = createTestTerminal()
      const answer = new AutocompletePrompt('Which?')
        .choices(['apple pie', 'cherry'])
        .stdin(stdin)
        .stdout(stdout)
        .run()

      await press(KEY.enter)

      expect(await answer).toBe('')
    })
  })
})
