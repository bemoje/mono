import type { ISearchPromptOptions } from '../types/ISearchPromptOptions'
import { KEY } from '../internal/createTestTerminal'
import type { Readable } from 'stream'
import type { Writable } from 'stream'
import { createTestTerminal } from '../internal/createTestTerminal'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'
import { runSearchPrompt } from '../runSearchPrompt'
import { vi } from 'vitest'

// The first string is the choice that is always listed first: selecting it selects none of the others.
const DATA = ['>>', 'crowbar', 'bar one', 'baz two', 'qux']

/**
 * Starts a search prompt on streams that the test types into.
 */
function start(searchOptions: ISearchPromptOptions = {}, listeners?: Parameters<typeof runSearchPrompt>[2]) {
  const { stdin, stdout, press, output } = createTestTerminal()
  const options: ISearchPromptOptions & { stdin: Readable; stdout: Writable } = { ...searchOptions, stdin, stdout }
  return { result: runSearchPrompt(DATA, options, listeners), press, output }
}

describe(runSearchPrompt.name, () => {
  it('should return what was typed, what it matched and the match that was selected', async () => {
    const { result, press } = start()
    await press('ba')
    await press(KEY.down)
    await press(KEY.down)
    await press(KEY.enter)

    const { input, matches, selected, metadata } = await result
    expect(input).toBe('ba')
    expect(matches).toEqual(['bar one', 'baz two', 'crowbar'])
    expect(selected).toBe('baz two')
    expect(metadata).toMatchObject({ input: 'ba', inputAfterStop: '', keywords: ['ba'] })
  })

  it('should select the first choice if no other one is moved to', async () => {
    const { result, press } = start()
    await press('qux')
    await press(KEY.enter)

    expect(await result).toMatchObject({ input: 'qux', matches: ['qux'], selected: '>>' })
  })

  it('should return every string as a match when nothing is typed', async () => {
    const { result, press } = start()
    await press(KEY.enter)

    expect(await result).toMatchObject({ input: '', matches: DATA.slice(1), selected: '>>' })
  })

  it('should return what was typed as a whole, whatever it is split by', async () => {
    const { result, press } = start()
    await press('bar|qux -- zzz')
    await press(KEY.enter)

    expect(await result).toMatchObject({ input: 'bar|qux -- zzz', matches: ['bar one', 'qux'] })
  })

  it('should search with the given options', async () => {
    const { result, press } = start({ filtering: { includes: false } })
    await press('ba')
    await press(KEY.enter)

    expect((await result).matches).toEqual(['bar one', 'baz two'])
  })

  it('should show the choices as the given functions render them', async () => {
    const { result, press, output } = start({
      preRender: (words) => words.map((word) => word.toUpperCase()),
      render: (words) => words.join('+'),
    })
    await press(KEY.enter)
    await result

    expect(output()).toContain('BAR+ONE')
  })

  it('should need no options', async () => {
    // Answers in place of the user, who cannot be given a terminal of the test's without options.
    prompts.override({ search: 'bar one' })
    try {
      expect(await runSearchPrompt(DATA)).toMatchObject({ input: '', matches: [], selected: 'bar one' })
    } finally {
      prompts.override({})
    }
  })

  it('should pass the listeners on to prompts', async () => {
    const onSubmit = vi.fn()
    const { result, press } = start({}, { onSubmit })
    await press('qux')
    await press(KEY.down)
    await press(KEY.enter)

    await result
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'search' }), 'qux', { search: 'qux' })
  })
})
