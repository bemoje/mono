import type { ChoiceMeta } from './types/ChoiceMeta'
import type { IChoice } from './types/IChoice'
import type { PromptObject } from './types/PromptObject'
import type { StyleFunction } from 'ansi-colors'
import type { SuggestOptions } from './types/SuggestOptions'
import colors from 'ansi-colors'
import { initChoices } from './initChoices'
import { regExact } from './regExact'
import { regIncludes } from './regIncludes'
import { regStartsWith } from './regStartsWith'

/**
 * Default suggest function for autocomplete prompts. Filters and highlights choices based on user input.
 *
 * @param input - The current user input string.
 * @param choices - The available choices to filter.
 *
 * @remarks
 * The input is split into keywords by spaces, and letter casing is ignored. A first keyword that starts with '!'
 * is not searched for but holds flags: 'C' makes the search case sensitive, and 'R' takes the keywords as regular
 * expressions. '!CR' does both.
 */
export async function suggestDefault(this: PromptObject, input: string, choices: IChoice<string>[]) {
  const opts: SuggestOptions = { caseInsensitive: true, regexMode: false }
  // Spaces only separate the keywords: an empty one would match no word exactly, and the start of every word
  const keywords = input.split(' ').filter(Boolean)
  if (keywords[0]?.startsWith('!')) {
    opts.caseInsensitive = !keywords[0].includes('C')
    opts.regexMode = keywords[0].includes('R')
    keywords.shift()
  }
  const data = initChoices<ChoiceMeta>(this, choices)

  if (!keywords.length) {
    return data.slice(0, 100).map((choice) => {
      choice.title = colors.gray.dim(choice.title)
      return choice
    })
  }

  const result: ChoiceMeta[] = [data[0]]

  getResult(result, opts, data, keywords, colors.bold.red, regExact)
  getResult(result, opts, data, keywords, colors.bold.magenta, regStartsWith)
  getResult(result, opts, data, keywords, colors.bold.cyan, regIncludes)

  data.forEach((choice) => {
    if (!result.includes(choice)) {
      choice.title = colors.dim.gray(choice.title)
      result.push(choice)
    }
  })

  return result
}

function getResult(
  result: ChoiceMeta[],
  opts: SuggestOptions,
  data: ChoiceMeta[],
  keywords: string[],
  color: StyleFunction,
  regex: (opts: SuggestOptions, kw: string) => RegExp
) {
  const regexes = keywords.map((kw) => regex(opts, kw))
  const s = data.filter((choice) => regexes.every((re) => choice.meta.words.some((word) => re.test(word))))
  s.forEach((choice) => {
    if (!result.includes(choice)) {
      // In every word of the title, what the first keyword that matches the word matches of it gets the color.
      choice.title = choice.meta.words
        .map((word) => {
          const re = regexes.find((re) => re.test(word))
          return re ? word.replace(re, (match) => color(match)) : word
        })
        .join(' ')
      result.push(choice)
    }
  })
}
