import type { IChoice } from './IChoice'
import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TValidate } from './TValidate'

/**
 * Interactive multi-select / autocompleteMultiselect prompt
 */
export interface IMultiselectPrompt<T extends string | number | boolean = number> extends ICommonPromptFields {
  type: 'multiselect'
  validate?: TValidate<T>
  format?: TFormat<T>
  instructions?: string
  choices?: IChoice<T>[]
  optionsPerPage?: number
  min?: number
  max?: number
  hint?: string
  warn?: string
}
