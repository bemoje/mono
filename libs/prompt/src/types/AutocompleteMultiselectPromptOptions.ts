import type { AutocompleteMultiSelectOptions } from '@clack/prompts'

/**
 * The options of the autocomplete prompt of `@clack/prompts`, and also a footer, earlier inputs and a second key.
 */
export type AutocompleteMultiselectPromptOptions<Value> = AutocompleteMultiSelectOptions<Value> & {
  /** lines under the options while the prompt is open, made for each frame anew; none when it gives nothing */
  footer?: () => string | undefined
  /** what is typed when the prompt opens */
  initialUserInput?: string
  /** what to say when no option matches what is typed: 'No matches' when not given, nothing when it gives nothing */
  noMatches?: () => string | undefined
  /** what was typed before, the last last: page up/down type it */
  history?: string[]
  /**
   * another key that submits: ctrl and the given letter, when its check gives true for what it would submit; its
   * label says what it does
   */
  secondConfirm?: { key: string; label: string; when?: (values: Value[]) => boolean }
}
