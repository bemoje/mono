import type { ICommonPromptFields } from './ICommonPromptFields'
import type { TActive } from './TActive'
import type { TFormat } from './TFormat'
import type { TInactive } from './TInactive'
import type { TValidate } from './TValidate'

/**
 * Toggle/switch prompt
 */
export interface ITogglePrompt<T extends boolean = boolean> extends ICommonPromptFields {
  type: 'toggle'
  validate?: TValidate<T>
  initial?: T
  format?: TFormat<T>
  active?: TActive
  inactive?: TInactive
}
