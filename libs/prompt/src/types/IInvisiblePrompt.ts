import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'
import type { TValidate } from './TValidate'

/**
 * Prompt where input is invisible, like sudo
 */
export interface IInvisiblePrompt<T extends string = string> extends ICommonPromptFields {
  type: 'invisible'
  validate?: TValidate<T>
  initial?: T
  format?: TFormat<T>
}
