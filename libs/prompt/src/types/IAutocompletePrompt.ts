import type { IChoice } from './IChoice'
import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TStyle } from './TStyle'
import type { TSuggest } from './TSuggest'
import type { TValidate } from './TValidate'

/**
 * Autocompletion prompt
 */
export interface IAutocompletePrompt<T extends string = string> extends ICommonPromptFields {
  type: 'autocomplete'
  validate?: TValidate<T>
  format?: TFormat<T>
  choices?: IChoice<T>[]
  suggest?: TSuggest<T>
  limit?: number
  style?: TStyle
  initial?: T
  clearFirst?: boolean
  fallback?: string
}
