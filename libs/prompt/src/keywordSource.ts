import type { Choice } from '@inquirer/core/list'
import { asChoice } from './internal/asChoice'
import { rankByKeywords } from './rankByKeywords'

/**
 * The function that the search prompt of `@inquirer/prompts` asks for its choices: those whose names have every
 * keyword typed, best first and highlighted, and every choice before anything is typed. The answer is shown as the
 * name was given.
 */
export function keywordSource<Value>(
  /** Values, whose names are themselves as strings, or choices of the search prompt. */
  choices: ReadonlyArray<Value | Choice<Value>>
): (term: string | undefined) => Choice<Value>[] {
  const all = choices.map((choice) => {
    return asChoice<Value>(choice)
  })
  const names = all.map((choice) => {
    return choice.name ?? String(choice.value)
  })
  return (term) => {
    return rankByKeywords(term ?? '', names).map(({ index, name }) => {
      return {
        ...all[index],
        name,
        short: all[index].short ?? names[index],
      }
    })
  }
}
