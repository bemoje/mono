import type { ISearchPromptOptions } from './types/ISearchPromptOptions'
import type { ISearchPromptResult } from './types/ISearchPromptResult'
import type { Options } from 'prompts'
import { createSearchPromptObject } from './createSearchPromptObject'
import { getSearchPromptMetaData } from './getSearchPromptMetaData'
import prompts from 'prompts'

/**
 * Start a command-line prompt in which the user can search a provided list.
 *
 * @param data - The list to search
 * @param options - options
 *
 * @returns the user input, its resulting matches, the match selected by the user
 *
 * @remarks
 * Returns
 * 1 100% matches always from beginning of searched strings/words
 * 2 100% matches anywhere in the searched strings/words
 *
 * If the first category can be narrowed down to exactly one result,
 * then it is immediately returned and the other category discarded.
 */
export async function runSearchPrompt(
  data: string[],
  options: ISearchPromptOptions = {},
  listeners?: Options
): Promise<ISearchPromptResult> {
  const prompt = createSearchPromptObject('search', data, options)
  const oSelected = await prompts(prompt, listeners)
  const metadata = getSearchPromptMetaData(prompt)
  const selected = oSelected.search
  const input = metadata.originalInput
  const matches = metadata.result
    .map((choice) => choice.value)
    .map((s) => s.trim())
    .filter((m) => !!m)
    .filter((m) => m !== '>>')
  return { input, matches, selected, metadata }
}
