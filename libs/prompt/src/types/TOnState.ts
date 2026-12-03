import type { PromptObject } from 'prompts'
import type { TStateObject } from './TStateObject'

/**
 * Callback for when the state of the current prompt changes. The function signature is (state)
 * @see TStateObject
 */
export type TOnState = (this: PromptObject, state: TStateObject) => void
