import type { IChoice } from './IChoice'
import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TValidate } from './TValidate'

/**
 * Interactive select prompt
 */
export interface ISelectPrompt<T extends string | number | boolean = number> extends ICommonPromptFields {
  type: 'select'
  validate?: TValidate<T>
  initial?: T
  format?: TFormat<T>
  hint?: string
  warn?: string
  choices?: IChoice<T>[]
}
