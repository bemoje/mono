import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TValidate } from './TValidate'

/**
 * Password prompt with masked input
 */
export interface IPasswordPrompt<T extends string = string> extends ICommonPromptFields {
  type: 'password'
  validate?: TValidate<T>
  initial?: T
  format?: TFormat<T>
}
