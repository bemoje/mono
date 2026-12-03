import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TStyle } from './TStyle'
import type { TValidate } from './TValidate'

/**
 * Number prompt
 */
export interface INumberPrompt<T extends number = number> extends ICommonPromptFields {
  type: 'number'
  validate?: TValidate<T>
  initial?: T
  format?: TFormat<T>
  min?: number
  max?: number
  float?: boolean
  round?: number
  increment?: number
  style?: TStyle
}
