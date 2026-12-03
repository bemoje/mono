import type { PromptObject } from 'prompts'

/**
 * Receive the user input and return the formatted value to be used inside the program. The value returned will be added to the response object.
 * The function signature is (val, values), where val is the value from the current prompt and values is the current response object in case you need to format based on previous responses.
 */
export type TFormat<T> = (this: PromptObject, val: string, values: Record<string, T>) => T
