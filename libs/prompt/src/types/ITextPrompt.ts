import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TStyle } from './TStyle'
import type { TValidate } from './TValidate'

/**
 * Text prompt
 */
export interface ITextPrompt<T extends string = string> extends ICommonPromptFields {
  type: 'text'
  validate?: TValidate<T>
  initial?: T
  style?: TStyle
  format?: TFormat<T>
}
