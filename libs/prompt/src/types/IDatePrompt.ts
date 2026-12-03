import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TLocales } from './TLocales'
import type { TValidate } from './TValidate'

/**
 * Date prompt
 */
export interface IDatePrompt<T extends Date = Date> extends ICommonPromptFields {
  type: 'date'
  validate?: TValidate<T>
  initial?: T
  locales?: TLocales
  mask?: string
}
