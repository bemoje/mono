import type { Choice } from 'prompts'
import type { ISearchPromptOptions } from '../types/ISearchPromptOptions'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import colors from 'ansi-colors'
import { createSearchPromptObject } from '../createSearchPromptObject'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getSearchPromptMetaData } from '../getSearchPromptMetaData'
import { it } from 'vitest'

// The first string is the choice that is always listed first, whatever is typed.
const DATA = ['>>', 'crowbar', 'bar one', 'baz two', 'qux']

/**
 * Creates a search prompt object, and what the tests need to use it the way `prompts` does:
 * - `suggest` returns the values of the choices that are listed for the input.
 * - `render` renders the prompt and returns the state it was rendered with.
 */
function create(options: ISearchPromptOptions = {}, data: string[] = DATA) {
  const prompt = createSearchPromptObject('search', data, options)
  const choices = prompt.choices as Choice[]

  const suggest = async (input: string, from: Choice[] = choices): Promise<string[]> => {
    const suggestions: Choice[] = await prompt.suggest!(input, from)
    return suggestions.map((choice) => choice.value)
  }

  const render = (state: { choices: Choice[]; suggestions?: Choice[]; msg?: string } = { choices }) => {
    // `prompts` passes its colors, which the search prompt does not use.
    prompt.onRender!.call(state, undefined as never)
    return state
  }

  const titleOf = (value: string) => choices.find((choice) => choice.value === value)?.title

  return { prompt, choices, suggest, render, titleOf, meta: getSearchPromptMetaData(prompt) }
}

describe(createSearchPromptObject.name, () => {
  const colorsWereEnabled = colors.enabled
  beforeAll(() => {
    colors.enabled = true
  })
  afterAll(() => {
    colors.enabled = colorsWereEnabled
  })

  describe('the prompt object', () => {
    it('should be an autocomplete prompt with a choice for every string', () => {
      const { prompt } = create()
      expect(prompt).toMatchObject({
        type: 'autocomplete',
        name: 'search',
        limit: 30,
        clearFirst: true,
        choices: DATA.map((value) => {
          return { title: value, value }
        }),
      })
      expect(prompt.initial).toBeUndefined()
    })

    it('should take the limit and the initial value from the options', () => {
      expect(create({ limit: 5, initial: 'qux' }).prompt).toMatchObject({ limit: 5, initial: 'qux' })
    })

    it('should keep the functions that render the choices to itself', () => {
      // `prompts` calls every function it finds on a prompt object that it does not know, to get a value from it.
      const { prompt } = create({ preRender: (words) => words, render: (words) => words.join(' ') })
      expect(prompt).not.toHaveProperty('preRender')
      expect(prompt).not.toHaveProperty('render')
    })

    it('should have meta data in which nothing is searched for yet', () => {
      expect(create().meta).toEqual({ originalInput: '', input: '', inputAfterStop: '', keywords: [], result: [] })
    })
  })

  describe('suggest', () => {
    it('should list every choice when nothing is typed', async () => {
      expect(await create().suggest('')).toEqual(DATA)
    })

    it('should list only the first choice when nothing matches', async () => {
      expect(await create().suggest('zzz')).toEqual(['>>'])
    })

    it('should list the choices with a word that starts with the keyword before those that contain it', async () => {
      expect(await create().suggest('ba')).toEqual(['>>', 'bar one', 'baz two', 'crowbar'])
    })

    it('should list a single choice with a word that starts with the keyword, and leave out the rest', async () => {
      // 'crowbar' contains 'bar' too.
      expect(await create().suggest('bar')).toEqual(['>>', 'bar one'])
    })

    it('should match several keywords against the words of a choice in their order', async () => {
      expect(await create().suggest('ba tw')).toEqual(['>>', 'baz two'])
    })

    it('should match the letters of a single keyword against the starts of the words', async () => {
      expect(await create().suggest('bo')).toEqual(['>>', 'bar one'])
      expect(await create().suggest('bt')).toEqual(['>>', 'baz two'])
    })

    it('should match keywords that are contained in the words in any order', async () => {
      expect(await create().suggest('ne ar')).toEqual(['>>', 'bar one'])
    })

    it('should be case sensitive by default', async () => {
      expect(await create().suggest('BA')).toEqual(['>>'])
    })

    it('should ignore letter casing if "caseSensitive" is false', async () => {
      const { suggest } = create({ filtering: { caseSensitive: false } })
      expect(await suggest('BA')).toEqual(['>>', 'bar one', 'baz two', 'crowbar'])
    })

    it('should not look at the starts of words if "startsWith" is false', async () => {
      const { suggest } = create({ filtering: { startsWith: false } })
      // In the order of the data: nothing is listed first for how it matches.
      expect(await suggest('ba')).toEqual(['>>', 'crowbar', 'bar one', 'baz two'])
    })

    it('should not list the choices that only contain the keyword if "includes" is false', async () => {
      const { suggest } = create({ filtering: { includes: false } })
      expect(await suggest('ba')).toEqual(['>>', 'bar one', 'baz two'])
    })

    it('should list every choice if both "startsWith" and "includes" are false', async () => {
      const { suggest } = create({ filtering: { startsWith: false, includes: false } })
      expect(await suggest('zzz')).toEqual(DATA)
    })

    it('should not change the filtering options it is given', async () => {
      const filtering = { includes: false }
      const { suggest } = create({ filtering })
      expect(filtering).toEqual({ includes: false })
      // The defaults still hold for what is not given: the starts of words are looked at.
      expect(await suggest('ba')).toEqual(['>>', 'bar one', 'baz two'])
    })

    it('should list only the choice that is typed in full, also when nothing is filtered', async () => {
      const { suggest } = create({ filtering: { startsWith: false, includes: false } })
      expect(await suggest('bar one')).toEqual(['>>', 'bar one'])
    })

    it('should split the choices and the input into words by the separator', async () => {
      const { suggest } = create({ separator: '-' }, ['>>', 'bar-one', 'baz-two'])
      expect(await suggest('o')).toEqual(['>>', 'bar-one'])
      expect(await suggest('ba-tw')).toEqual(['>>', 'baz-two'])
    })

    it('should list what matches either side of "|"', async () => {
      const { suggest, meta } = create()
      expect(await suggest('bar|qux')).toEqual(['>>', 'bar one', 'qux'])
      expect(meta.keywords).toEqual(['bar', 'qux'])
    })

    it('should use the given string in place of "|"', async () => {
      const { suggest } = create({ searchOrUnion: ' or ' })
      expect(await suggest('bar or qux')).toEqual(['>>', 'bar one', 'qux'])
    })

    it('should not search for what comes after " -- "', async () => {
      const { suggest, meta } = create()
      expect(await suggest('bar -- zzz')).toEqual(['>>', 'bar one'])
      expect(meta).toMatchObject({ input: 'bar', inputAfterStop: 'zzz', keywords: ['bar'] })
    })

    it('should use the given string in place of " -- "', async () => {
      const { suggest, meta } = create({ searchStopSequence: ':' })
      expect(await suggest('bar:zzz')).toEqual(['>>', 'bar one'])
      expect(meta).toMatchObject({ input: 'bar', inputAfterStop: 'zzz', keywords: ['bar'] })
    })

    it('should record the last search in the meta data', async () => {
      const { suggest, meta, choices } = create()
      await suggest('ba')
      expect(meta).toEqual({
        originalInput: 'ba',
        input: 'ba',
        inputAfterStop: '',
        keywords: ['ba'],
        result: [choices[0], choices[2], choices[3], choices[1]],
      })
    })

    it('should record what was typed as a whole, whatever it is split by', async () => {
      const { suggest, meta } = create()
      await suggest('bar|qux')
      expect(meta).toMatchObject({ originalInput: 'bar|qux', input: 'bar|qux', keywords: ['bar', 'qux'] })
      await suggest('bar|qux -- zzz')
      expect(meta).toMatchObject({ originalInput: 'bar|qux -- zzz', input: 'bar|qux', inputAfterStop: 'zzz' })
    })

    it('should leave out a choice that the prompt object was not created with', async () => {
      const foreign: Choice = { title: 'bat', value: 'bat' }

      const byStart = create()
      expect(await byStart.suggest('ba', [...byStart.choices, foreign])).toEqual([
        '>>',
        'bar one',
        'baz two',
        'crowbar',
      ])

      const byContent = create({ filtering: { startsWith: false } })
      expect(await byContent.suggest('ba', [...byContent.choices, foreign])).toEqual([
        '>>',
        'crowbar',
        'bar one',
        'baz two',
      ])
    })
  })

  describe('onRender', () => {
    it('should show the number of listed choices as the message', async () => {
      const { suggest, render } = create()
      expect(render().msg).toBe('0')
      await suggest('ba')
      expect(render().msg).toBe('4')
    })

    it('should highlight the keyword at the start of a word in magenta, and elsewhere in blue', async () => {
      const { suggest, render, titleOf } = create()
      await suggest('ba')
      render()
      expect(titleOf('bar one')).toBe(`${colors.magenta('ba')}r one`)
      expect(titleOf('baz two')).toBe(`${colors.magenta('ba')}z two`)
      expect(titleOf('crowbar')).toBe(`crow${colors.blue('ba')}r`)
      expect(titleOf('qux')).toBe('qux')
    })

    it('should highlight what is searched for now, not what was searched for before', async () => {
      const { suggest, render, titleOf } = create()
      await suggest('ba')
      render()
      await suggest('qu')
      render()
      expect(titleOf('bar one')).toBe('bar one')
      expect(titleOf('qux')).toBe(`${colors.magenta('qu')}x`)
    })

    it('should not highlight the start of a word if "startsWith" is false', async () => {
      const { suggest, render, titleOf } = create({ filtering: { startsWith: false } })
      await suggest('ba')
      render()
      expect(titleOf('bar one')).toBe(`${colors.blue('ba')}r one`)
    })

    it('should not highlight inside a word if "includes" is false', async () => {
      const { suggest, render, titleOf } = create({ filtering: { includes: false } })
      await suggest('ba')
      render()
      expect(titleOf('bar one')).toBe(`${colors.magenta('ba')}r one`)
      expect(titleOf('crowbar')).toBe('crowbar')
    })

    it('should join the words with the separator', async () => {
      const { suggest, render, titleOf } = create({ separator: '-' }, ['>>', 'bar-one', 'baz-two'])
      await suggest('tw')
      render()
      expect(titleOf('baz-two')).toBe(`baz-${colors.magenta('tw')}o`)
    })

    it('should show the words as pre-rendered, and search the words as given', async () => {
      const { suggest, render, titleOf } = create({ preRender: (words) => words.map((word) => `<${word}>`) })
      expect(await suggest('<')).toEqual(['>>'])
      expect(await suggest('ba')).toEqual(['>>', 'bar one', 'baz two', 'crowbar'])
      render()
      expect(titleOf('bar one')).toBe(`<${colors.magenta('ba')}r> <one>`)
      expect(titleOf('qux')).toBe('<qux>')
    })

    it('should show the choices as the given function renders them from their words and the keywords', async () => {
      const { suggest, render, titleOf } = create({
        render: (words, keywords) => `${words.join('+')} (${keywords.join(',')})`,
      })
      await suggest('ba o')
      render()
      expect(titleOf('bar one')).toBe('bar+one (ba,o)')
    })

    it('should give that function the words as pre-rendered', async () => {
      const { render, titleOf } = create({
        preRender: (words) => words.map((word) => word.toUpperCase()),
        render: (words) => words.join('+'),
      })
      render()
      expect(titleOf('bar one')).toBe('BAR+ONE')
    })

    it('should give the suggestions the titles of their choices', async () => {
      const { suggest, render, choices } = create()
      await suggest('ba')
      // `prompts` lists copies of the choices, and a fallback that is not one of them.
      const suggestions: Choice[] = [
        { title: 'bar one', value: 'bar one' },
        { title: 'no matches found', value: undefined },
      ]
      render({ choices, suggestions })
      expect(suggestions).toEqual([
        { title: `${colors.magenta('ba')}r one`, value: 'bar one' },
        { title: 'no matches found', value: undefined },
      ])
    })

    it('should leave a choice alone that the prompt object was not created with', async () => {
      const { suggest, render, choices } = create()
      const foreign: Choice = { title: 'bat', value: 'bat' }
      await suggest('ba')
      render({ choices: [...choices, foreign] })
      expect(foreign.title).toBe('bat')
    })
  })
})
