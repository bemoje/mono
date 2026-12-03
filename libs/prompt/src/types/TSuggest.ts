import type { IChoice } from './IChoice'
import type { PromptObject } from 'prompts'

/**
 * Filter function. Defaults to sort by title property. suggest should always return a promise. Filters using title by default
 */
export type TSuggest<T> = (this: PromptObject, input: T, choices: IChoice<T>[]) => Promise<IChoice<T>[]>
