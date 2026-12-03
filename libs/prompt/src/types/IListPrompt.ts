import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TStyle } from './TStyle'
import type { TValidate } from './TValidate'

/**
 * List prompt, split intput string by `seperator`
 */
export interface IListPrompt<T extends string = string> extends ICommonPromptFields {
  type: 'list'
  validate?: TValidate<T>
  style?: TStyle
  format?: TFormat<T>
  initial?: T
  separator?: string
}
