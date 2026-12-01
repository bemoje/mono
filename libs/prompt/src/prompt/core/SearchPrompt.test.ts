import { KEY } from '../../internal/createTestTerminal'
import { SearchPrompt } from './SearchPrompt'
import { createTestTerminal } from '../../internal/createTestTerminal'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const DATA = ['crowbar', 'bar one', 'baz two', 'qux']

/**
 * Creates a search prompt with the choices above, on streams that the test types into.
 */
function create() {
  const { stdin, stdout, press, output } = createTestTerminal()
  const prompt = new SearchPrompt('Find').choices(DATA).stdin(stdin).stdout(stdout)
  return { prompt, press, output }
}

describe(SearchPrompt.name, () => {
  it('should be an autocomplete prompt', () => {
    expect(new SearchPrompt('Find').getData()).toEqual({ type: 'autocomplete', name: 'value', message: 'Find' })
  })

  it('should set its options', () => {
    const format = (value: string) => value.trim()
    const prompt = new SearchPrompt('Find')
      .initial('qux')
      .clearFirst(false)
      .limit(5)
      .separator('-')
      .format(format)
      .style('emoji')
    expect(prompt.getData()).toEqual({
      type: 'autocomplete',
      name: 'value',
      message: 'Find',
      initial: 'qux',
      clearFirst: false,
      limit: 5,
      separator: '-',
      format,
      style: 'emoji',
    })
  })

  it('should use the defaults for the options that are set without a value', () => {
    const prompt = new SearchPrompt('Find').clearFirst().limit().separator().style()
    expect(prompt.getData()).toMatchObject({ clearFirst: true, limit: 25, separator: ' ', style: 'default' })
  })

  it('should take the choices and the search options that were set last', async () => {
    const { prompt, press } = create()
    const result = prompt
      .choices(['other'])
      .choices(DATA)
      .searchStopSequence('?')
      .searchStopSequence(':')
      .filtering({ startsWith: false })
      .filtering({ includes: false })
      .preRender((words) => words)
      .preRender((words) => words)
      .render((words) => words.join(' '))
      .render((words) => words.join(' '))
      .run()
    await press('ba:zzz')
    await press(KEY.enter)

    expect(await result).toMatchObject({
      matches: ['bar one', 'baz two'],
      metadata: { input: 'ba', inputAfterStop: 'zzz' },
    })
  })

  describe('clone', () => {
    it('should search the same choices with the same search options', async () => {
      const { prompt, press, output } = create()
      const clone = prompt
        .searchStopSequence(':')
        .filtering({ includes: false })
        .render((words) => words.join('+'))
        .clone()
      expect(clone).toBeInstanceOf(SearchPrompt)
      expect(clone).not.toBe(prompt)

      const result = clone.run()
      await press('ba:zzz')
      await press(KEY.enter)

      expect(await result).toMatchObject({
        matches: ['bar one', 'baz two'],
        metadata: { input: 'ba', inputAfterStop: 'zzz' },
      })
      expect(output()).toContain('bar+one')
    })

    it('should not share its filtering options with the original', async () => {
      const filtering = { includes: false }
      const { prompt, press } = create()
      const clone = prompt.filtering(filtering).clone()
      filtering.includes = true

      const result = clone.run()
      await press('ba')
      await press(KEY.enter)

      expect((await result).matches).toEqual(['bar one', 'baz two'])
    })
  })

  describe('run', () => {
    it('should search the choices for what is typed, and return the selected one', async () => {
      const { prompt, press } = create()
      const result = prompt.run()
      await press('ba')
      await press(KEY.down)
      await press(KEY.enter)

      expect(await result).toMatchObject({
        input: 'ba',
        matches: ['bar one', 'baz two', 'crowbar'],
        selected: 'bar one',
      })
    })

    it('should list a first choice that selects none of the given ones', async () => {
      const { prompt, press } = create()
      const result = prompt.run()
      await press('ba')
      await press(KEY.enter)

      expect((await result).selected).toBe('>>')
    })

    it('should stop searching at the stop sequence', async () => {
      const { prompt, press } = create()
      const result = prompt.searchStopSequence(':').run()
      await press('qux:zzz')
      await press(KEY.enter)

      expect(await result).toMatchObject({
        matches: ['qux'],
        metadata: { input: 'qux', inputAfterStop: 'zzz' },
      })
    })

    it('should search with the filtering options', async () => {
      const { prompt, press } = create()
      const result = prompt.filtering({ caseSensitive: false, includes: false }).run()
      await press('BA')
      await press(KEY.enter)

      expect((await result).matches).toEqual(['bar one', 'baz two'])
    })

    it('should split the choices into words by the separator', async () => {
      const { stdin, stdout, press } = createTestTerminal()
      const result = new SearchPrompt('Find')
        .choices(['bar-one', 'baz-two'])
        .separator('-')
        // Without the separator, 'two' is not a word that starts with 'tw', but only a part of the one word.
        .filtering({ includes: false })
        .stdin(stdin)
        .stdout(stdout)
        .run()
      await press('tw')
      await press(KEY.enter)

      expect((await result).matches).toEqual(['baz-two'])
    })

    it('should show the choices as pre-rendered', async () => {
      const { prompt, press, output } = create()
      const result = prompt.preRender((words) => words.map((word) => word.toUpperCase())).run()
      await press(KEY.enter)
      await result

      expect(output()).toContain('BAR ONE')
      expect(output()).not.toContain('bar one')
    })

    it('should show the choices as the given function renders them', async () => {
      const { prompt, press, output } = create()
      const result = prompt.render((words) => words.join('+')).run()
      await press(KEY.enter)
      await result

      expect(output()).toContain('bar+one')
    })

    it('should pass the options on to prompts', async () => {
      const onSubmit = vi.fn()
      const { prompt, press } = create()
      const result = prompt.run({ onSubmit })
      await press('qux')
      await press(KEY.down)
      await press(KEY.enter)
      await result

      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'search' }), 'qux', { search: 'qux' })
    })
  })
})
