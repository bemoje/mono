import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TFormat } from './TFormat'

/**
 * Classic yes/no prompt
 */
export interface IConfirmPrompt<T extends boolean = boolean> extends ICommonPromptFields {
  type: 'confirm'
  name: string
  initial?: T
  format?: TFormat<T>
}
