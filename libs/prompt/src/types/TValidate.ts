import type { PromptObject } from 'prompts'

/**
 * Receive user input. Should return true if the value is valid, and an error message String otherwise. If false is returned, a default error message is shown
 */
export type TValidate<T> = (this: PromptObject, value: T) => boolean | string
