import type { IChoice } from '../types/IChoice'
import type { PromptObject } from 'prompts'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { suggestDefault } from '../suggestDefault'

describe(suggestDefault.name, () => {
  const TITLES = ['>>', 'apple pie', 'pineapple', 'Apple', 'cherry']

  // Returns the titles of what a prompt with the choices above suggests for the input, without their colors.
  const suggest = async (input: string) => {
    const prompt: PromptObject = { type: 'autocomplete', name: 'value' }
    const choices: IChoice<string>[] = TITLES.map((title) => {
      return { title, value: title }
    })
    const suggestions = await suggestDefault.call(prompt, input, choices)
    return { suggestions, titles: suggestions.map((choice) => colors.unstyle(choice.title)) }
  }

  const colorsWereEnabled = colors.enabled
  beforeAll(() => {
    colors.enabled = true
  })
  afterAll(() => {
    colors.enabled = colorsWereEnabled
  })

  it('should return every choice, dimmed, when nothing is typed', async () => {
    for (const input of ['', '   ']) {
      const { suggestions } = await suggest(input)
      expect(suggestions.map((choice) => choice.title)).toEqual(TITLES.map((title) => colors.gray.dim(title)))
      expect(suggestions.map((choice) => choice.value)).toEqual(TITLES)
    }
  })

  it('should return no more than 100 choices when nothing is typed', async () => {
    const prompt: PromptObject = { type: 'autocomplete', name: 'value' }
    const choices: IChoice<string>[] = Array.from({ length: 150 }, (_, i) => {
      return { title: `choice ${i}` }
    })
    expect(await suggestDefault.call(prompt, '', choices)).toHaveLength(100)
  })

  it('should put the first choice first, whatever is typed', async () => {
    expect((await suggest('cherry')).titles[0]).toBe('>>')
  })

  it('should order by how well a word of the title matches: exactly, at its start, anywhere', async () => {
    // 'apple pie' and 'Apple' have the word itself, 'pineapple' only contains it.
    expect((await suggest('apple')).titles).toEqual(['>>', 'apple pie', 'Apple', 'pineapple', 'cherry'])
    // 'pineapple' starts with it, nothing else has it.
    expect((await suggest('pine')).titles).toEqual(['>>', 'pineapple', 'apple pie', 'Apple', 'cherry'])
  })

  it('should keep the choices that do not match, dimmed, after those that do', async () => {
    const { suggestions } = await suggest('apple')
    expect(suggestions.at(-1)?.title).toBe(colors.dim.gray('cherry'))
  })

  it('should highlight what matches in a word: red for the word itself, magenta at its start, cyan elsewhere', async () => {
    const titleOf = async (input: string, value: string) =>
      (await suggest(input)).suggestions.find((choice) => choice.value === value)?.title

    expect(await titleOf('apple', 'apple pie')).toBe(`${colors.bold.red('apple')} pie`)
    expect(await titleOf('apple', 'Apple')).toBe(colors.bold.red('Apple'))
    expect(await titleOf('pine', 'pineapple')).toBe(`${colors.bold.magenta('pine')}apple`)
    expect(await titleOf('apple', 'pineapple')).toBe(`pine${colors.bold.cyan('apple')}`)
    expect(await titleOf('apple', '>>')).toBe('>>')
  })

  it('should highlight every keyword in the word that it matches', async () => {
    const { suggestions } = await suggest('pie apple')
    expect(suggestions[1].title).toBe(`${colors.bold.red('apple')} ${colors.bold.red('pie')}`)
  })

  it('should only match a choice that has every keyword', async () => {
    // 'Apple' and 'pineapple' have no word with 'pie'.
    expect((await suggest('apple pie')).titles).toEqual(['>>', 'apple pie', 'pineapple', 'Apple', 'cherry'])
  })

  it('should take the keywords literally by default', async () => {
    expect((await suggest('^a.+e$')).titles).toEqual(TITLES)
  })

  it('should take the keywords as regular expressions after a first keyword "!R"', async () => {
    expect((await suggest('!R ^a.+e$')).titles).toEqual(['>>', 'apple pie', 'Apple', 'pineapple', 'cherry'])
  })

  it('should ignore letter casing by default', async () => {
    expect((await suggest('APPLE')).titles).toEqual(['>>', 'apple pie', 'Apple', 'pineapple', 'cherry'])
  })

  it('should match letter casing after a first keyword "!C"', async () => {
    // 'Apple' no longer matches.
    expect((await suggest('!C apple')).titles).toEqual(['>>', 'apple pie', 'pineapple', 'Apple', 'cherry'])
  })

  it('should take spaces only as what separates the keywords: more of them, or one at the end, change nothing', async () => {
    const expected = (await suggest('apple')).titles
    expect((await suggest('apple ')).titles).toEqual(expected)
    expect((await suggest('  apple   ')).titles).toEqual(expected)
  })

  it('should return every choice, dimmed, for flags without a keyword', async () => {
    const { suggestions } = await suggest('!C')
    expect(suggestions.map((choice) => choice.title)).toEqual(TITLES.map((title) => colors.gray.dim(title)))
  })

  it('should combine the flags of the first keyword', async () => {
    // As a regular expression that matches letter casing, only 'Apple' matches.
    expect((await suggest('!CR ^A.+e$')).titles).toEqual(['>>', 'Apple', 'apple pie', 'pineapple', 'cherry'])
    expect((await suggest('!RC ^A.+e$')).titles).toEqual(['>>', 'Apple', 'apple pie', 'pineapple', 'cherry'])
  })

  it('should not search for a first keyword that starts with "!", whatever comes after it', async () => {
    const expected = (await suggest('apple')).titles
    expect((await suggest('! apple')).titles).toEqual(expected)
    expect((await suggest('!x apple')).titles).toEqual(expected)
  })
})
