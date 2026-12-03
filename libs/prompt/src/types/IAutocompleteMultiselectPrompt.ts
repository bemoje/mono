import type { IChoice } from './IChoice'
import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TSuggest } from './TSuggest'
import type { TValidate } from './TValidate'

/**
 * Interactive multi-select / autocompleteMultiselect prompt
 */
export interface IAutocompleteMultiselectPrompt<T extends string = string> extends ICommonPromptFields {
  type: 'autocompleteMultiselect'
  validate?: TValidate<T>
  format?: TFormat<T>
  instructions?: string
  choices?: IChoice<T>[]
  suggest?: TSuggest<T>
  optionsPerPage?: number
  min?: number
  max?: number
  hint?: string
  warn?: string
}
