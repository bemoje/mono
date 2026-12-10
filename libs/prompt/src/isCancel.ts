import type { CANCEL_SYMBOL } from '@clack/core'
import { isCancel as isCancelSymbol } from '@clack/core'

/**
 * Whether what a prompt of this lib resolved to (`AutocompleteMultiselectPrompt.start`) says that it was cancelled.
 * Ask this one, not `isCancel` of `@clack/prompts`: a program that has loaded clack twice imports one that does not
 * know the cancel symbol of the other, which is the one that the prompts of this lib resolve to.
 */
export function isCancel(value: unknown): value is typeof CANCEL_SYMBOL {
  return isCancelSymbol(value)
}
