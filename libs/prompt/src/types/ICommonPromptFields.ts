import type { PromptObject } from 'prompts'
import type { PromptType } from 'prompts'
import type { TOnRender } from './TOnRender'
import type { TOnState } from './TOnState'
import type { TStdin } from './TStdin'
import type { TStdout } from './TStdout'

/**
 * PromptObject with the fields they all have in common.
 */
export interface ICommonPromptFields extends PromptObject {
  type: PromptType
  name: string
  message: string
  onRender?: TOnRender
  onState?: TOnState
  stdin?: TStdin
  stdout?: TStdout
}
